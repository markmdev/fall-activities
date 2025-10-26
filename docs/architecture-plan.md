# Architecture Plan

## Guiding Principles
- Ship a resilient, privacy-aware image generation platform that can scale from the current prototype to 100k MAU.
- Favor modular boundaries to enable a parallel web and native roadmap without rewrites.
- Maintain fast iteration for experiments (model swaps, prompt tweaks) while keeping production safety nets in place.

## Monorepo Layout (Turborepo + pnpm)
- `apps/web`: Next.js 15 app used for rapid iteration, Clerk-authenticated UI, and future marketing pages.
- `apps/api`: Hono server (Node runtime) exposing typed REST + optional WebSocket endpoints; deployable to Fly.io, Vercel Edge, or Cloudflare Workers.
- `apps/native`: Placeholder React Native app that consumes shared UI/state once mobile work begins.
- `packages/core`: Domain logic, supabase client wrappers, model orchestration interfaces, background job contracts.
- `packages/ui`: Headless, theme-aware UI primitives shared between web and native (via React Native Web or separate adapters).
- `packages/config`: ESLint, Tailwind (v4), TS configs, and shared env parsing helpers (zod).
- `packages/types`: zod schemas + TypeScript types generated from supabase and OpenAPI specs to keep everything in sync.

## Backend Service (Hono)
- Routes: `/auth/*` (session exchange via Clerk), `/friends`, `/generations`, `/images`, `/models`.
- Use `@hono/zod-openapi` for typed requests/responses and auto docs feeding the web app SDK.
- Persistence: Supabase Postgres for relational data; leverage edge functions or Deno KV only if latency sensitive.
- Storage: Supabase storage buckets or Cloudflare R2 for generated image assets; signed URLs for delivery.
- Background work: Queue (Upstash QStash or Supabase Queues) triggering workers that call chosen model provider (Flux, Gemini Nano, etc.).
- Observability: Sentry SDK, structured logs via pino, metrics via OpenTelemetry to Honeycomb or Grafana Cloud.
- Rate limiting: Hono middleware + Upstash Redis to protect generation endpoints and prevent abuse.

## Frontend (Next.js Web)
- Keep App Router; migrate data fetching to TanStack Query with strongly typed client generated from the Hono OpenAPI spec.
- Remove community feed and social reactions; focus on selfie capture, friend selection, and personal gallery.
- Integrate Clerk multi-session handling for user/friend flows and use Supabase Row Level Security for server-side guards.
- Build camera flows using existing `generate` components, but refactor into composable steps (capture → model options → submit → progress).
- Use server actions sparingly; prefer calling the API to keep parity with future React Native clients.

## Async Job Pattern (3-Layer Architecture)

**CRITICAL: Image generation MUST be asynchronous. DO NOT call business logic directly from API endpoints.**

### Why Async?
- Gemini API calls take 10-30 seconds per generation
- Blocking HTTP requests cause timeouts and poor UX
- Async pattern enables retries, progress tracking, and queue management

### Layer Responsibilities

**Layer 1: Pure Business Logic (`packages/core`)**
- **Purpose**: Execute image generation with zero side effects
- **Interface**: `ImageGenerationProvider.generate(params) -> Promise<GenerationResult>`
- **Input**: All data as parameters (themeName, base64 photos, customPrompt)
- **Output**: Pure result (imageBase64, prompt, modelId, metadata)
- **NOT responsible for**: Database writes, job tracking, storage uploads, status management

**Layer 2: HTTP API (`apps/api`)**
- **Purpose**: Job creation and status tracking via REST endpoints
- **Routes**: POST /v1/generations, GET /v1/generations/:id
- **Responsibilities**:
  - Validate request payload
  - Create `generation_request` record (status='queued')
  - Enqueue background job (via QStash/Supabase Queues)
  - Return `202 Accepted` with jobId immediately
  - Provide status polling endpoint
- **NOT responsible for**: Calling model providers, executing generation

**Layer 3: Background Worker**
- **Purpose**: Orchestrate data fetching, generation, and result storage
- **Triggered by**: Queue messages from Layer 2
- **Workflow**:
  1. Fetch theme from `themes` table by id/slug
  2. Fetch creator selfie and participant avatars from storage
  3. Convert images to base64
  4. Call Layer 1: `provider.generate(params)`
  5. Upload generated image to storage bucket
  6. Create `generation_assets` record with storage path
  7. Update `generation_request` status to 'completed'
  8. (Optional) Send webhook/notification to user
- **Error handling**: Update status to 'failed' with failure_reason, implement retry logic

### Request Flow Example

```typescript
// Layer 2 - API Endpoint (apps/api/src/routes/generations.ts)
app.post('/v1/generations', async (c) => {
  const { themeId, selfieId, participantIds, customPrompt } = await c.req.json()

  // 1. Validate auth
  const userId = c.get('userId')

  // 2. Create generation request (status='queued')
  const request = await supabase
    .from('generation_requests')
    .insert({
      creator_id: userId,
      primary_photo_id: selfieId,
      theme_id: themeId,
      custom_prompt: customPrompt,
      status: 'queued'
    })
    .select()
    .single()

  // 3. Link participants
  if (participantIds?.length) {
    await supabase.from('generation_participants').insert(
      participantIds.map(id => ({ request_id: request.id, profile_id: id }))
    )
  }

  // 4. Enqueue background job
  await qstash.publishJSON({
    url: process.env.WORKER_URL + '/process-generation',
    body: { requestId: request.id }
  })

  // 5. Return 202 Accepted (NOT 200 OK)
  return c.json({
    jobId: request.id,
    status: 'queued',
    statusUrl: `/v1/generations/${request.id}`
  }, 202)
})

// Layer 3 - Worker (apps/worker/src/process-generation.ts)
async function processGeneration(requestId: string) {
  try {
    // 1. Fetch request and related data
    const request = await supabase
      .from('generation_requests')
      .select('*, theme:themes(*), selfie:selfies(*), participants:generation_participants(profile:profiles(*))')
      .eq('id', requestId)
      .single()

    // 2. Update status to processing
    await supabase
      .from('generation_requests')
      .update({ status: 'processing' })
      .eq('id', requestId)

    // 3. Prepare inputs for Layer 1
    const creatorPhotoBase64 = await fetchAndConvert(request.selfie.storage_path)
    const participantPhotosBase64 = await Promise.all(
      request.participants.map(p => fetchAndConvert(p.profile.avatar_url))
    )

    // 4. Call Layer 1 (pure business logic)
    const provider = new NanoBananaProvider()
    const result = await provider.generate({
      themeName: request.theme.name,
      creatorPhotoBase64,
      participantPhotosBase64,
      customPrompt: request.custom_prompt
    })

    // 5. Upload generated image to storage
    const storagePath = `${request.creator_id}/${requestId}.png`
    await supabase.storage
      .from('generated-images')
      .upload(storagePath, Buffer.from(result.imageBase64, 'base64'))

    // 6. Create generation asset record
    await supabase
      .from('generation_assets')
      .insert({
        request_id: requestId,
        storage_path: storagePath,
        visibility: 'private'
      })

    // 7. Mark request as completed
    await supabase
      .from('generation_requests')
      .update({ status: 'completed', completed_at: new Date() })
      .eq('id', requestId)

  } catch (error) {
    // Update to failed status
    await supabase
      .from('generation_requests')
      .update({
        status: 'failed',
        failure_reason: error.message
      })
      .eq('id', requestId)

    throw error // Let queue handle retry
  }
}
```

### Anti-Patterns to Avoid

❌ **DO NOT** call `provider.generate()` directly from API endpoint:
```typescript
// WRONG - Synchronous execution blocks HTTP request
app.post('/v1/generations', async (c) => {
  const provider = new NanoBananaProvider()
  const result = await provider.generate(params) // 10-30 second blocking call!
  return c.json({ image: result.imageBase64 }) // Request timeout
})
```

❌ **DO NOT** put orchestration logic in `packages/core`:
```typescript
// WRONG - Business logic should not fetch from database
class NanoBananaProvider {
  async generate(requestId: string) {
    const data = await supabase.from('generation_requests').select() // NO!
    const result = await this.callGeminiAPI(data)
    await supabase.from('generation_assets').insert() // NO!
    return result
  }
}
```

❌ **DO NOT** return generated image in API response:
```typescript
// WRONG - Defeats purpose of async pattern
app.post('/v1/generations', async (c) => {
  const request = await createRequest()
  await qstash.publish({ requestId: request.id })

  // Waiting for result defeats async pattern
  while (request.status !== 'completed') {
    await sleep(1000)
  }

  return c.json({ image: request.result }) // NO!
})
```

### Migration from Legacy Patterns

The codebase previously had synchronous generation in Next.js server actions. These patterns are **deprecated**:
- Old: Server action calls `generateImage()` → waits → returns image
- New: API creates request → returns jobId → worker processes asynchronously
- Frontend: Poll status endpoint or use WebSocket for progress updates

## Shared Model Orchestration
- Define `ImageGenerationProvider` interface in `packages/core` with pure `generate()` method (see Layer 1 above).
- Implement provider adapters (`fluxProvider`, `nanoBananaProvider`) behind feature flags; allow weighted routing for A/B tests.
- Persist model metadata (`model_id`, `seed`, `prompt`) alongside generated image records for reproducibility and analytics.

## Data & Security
- Normalize entities: `users`, `friends`, `generation_requests`, `generated_images`, `model_variants`.
- Enforce friend relationships as mutual edges to keep privacy simple; only share assets between linked users.
- Store raw selfies in short-lived encrypted storage, purge after generation, and keep only derived artifacts.
- Centralize environment configuration with `packages/config/env.ts`, validated on boot.

## Testing & Quality
- Unit tests: Vitest + Testing Library for React; Supertest for Hono routes; Mock Service Worker for API stubs.
- Integration: Playwright E2E covering critical user journeys; schedule nightly smoke run.
- Contract tests: JSON-schema or `zod` validation ensuring API and clients stay aligned.
- CI: GitHub Actions (pnpm cache, build, lint, test, e2e); merge blocked without a green pipeline.
- Load testing: k6 or Artillery scripts validating 2000 DAU scenarios on `/generations`.

## Path to React Native
- Start `apps/native` after web parity; reuse TanStack Query hooks and domain logic from `packages/core`.
- Share the friends/generation forms by extracting state machines (XState or Zustand) that are platform agnostic.
- Target Expo for faster build/test loops; integrate Clerk's React Native SDK; reuse Supabase client.
- Use Fastlane + EAS for deployment; maintain unified feature flags via Supabase config or LaunchDarkly.

## Deployment Checklist
- Observability dashboards for latency, queue depth, and model failures.
- Blue/green deploys for Hono API with automated rollback.
- CDN (Cloudflare) in front of static assets and Next.js pages.
- Incident runbooks documented in `docs/operations.md` (to create).
