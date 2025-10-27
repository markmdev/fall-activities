# Task Backlog

## Immediate (Sprint 1)
- [x] Adopt pnpm workspace tooling (update docs and scripts).
- [x] Resolve legacy lint errors to unblock `pnpm lint` (see TASK-003).
- [x] Complete Supabase schema audit and transition plan (see TASK-002).
- [x] Spin up Turborepo scaffolding and migrate current Next.js app into `apps/web`.
- [x] Create shared `packages/types` with Supabase-generated typings. (TASK-004)
- [x] Remove feed-related routes/components (`src/app/feed`, `FeedCard`, likes/comments hooks). (TASK-007)
- [x] Document environment variables and secrets needed for Clerk, Supabase, and model providers. (see TASK-006)
- [x] Enable Sentry (or chosen APM) keys in staging environment. (see TASK-008)
- [x] Unblock `pnpm --filter web build` (see TASK-005).

## Backend (Phase 2 - Critical Path)

### Foundation
- [x] Scaffold Hono app (`apps/api`) with base middleware (logging, error handling, auth). (TASK-009)
- [x] Implement Clerk session verification and Supabase RLS policies. (TASK-010)

### Database Migration (CRITICAL - blocks all endpoints)
- [x] Design and implement migration for new schema: `generation_requests`, `generation_assets`, `friend_edges`, `profile_photos`, `model_variants`. (TASK-011)
- [x] Backfill existing data from `generated_images` → `generation_requests` + `generation_assets`. (TASK-011)
- [x] Migrate `source_photos` → `profile_photos` with expiry/purge fields. (TASK-011)
- [x] Migrate `friendships` → `friend_edges` with reciprocal enforcement. (TASK-011)
- [x] Drop deprecated tables: `likes`, `comments`, `activities`. (TASK-011)
- [x] Truncate all database tables for clean production start. (TASK-012)

### Core Packages (CRITICAL - needed for domain logic)
- [x] Create `packages/core` with domain logic, Supabase client wrappers, and background job contracts. (TASK-013)
- [x] Implement `ImageGenerationProvider` interface in `packages/core`. (TASK-013)
- [x] Create provider adapters: `nanoBananaProvider` implemented. (TASK-013)
- [ ] Create additional provider adapter: `fluxProvider` with feature flags. (LATER)
- [ ] Add environment config package: `packages/config/env.ts` with zod validation.

### Architecture Fixes (CRITICAL - fix schema and architectural issues)
- [x] Rename `profile_photos` table to `selfies` for semantic clarity. (TASK-015)
- [x] Create `themes` table to replace dropped `activities` table. (TASK-015)
- [x] Add `theme_id` to `generation_requests` for themed generation workflows. (TASK-015)
- [x] Fix broken RLS policies that reference non-existent `friends` table. (TASK-016)
- [x] Remove dead `activityId` code that references dropped activities table. (TASK-016)
- [x] Refactor NanoBananaProvider to pure business logic (remove fake async, database writes). (TASK-017)
- [x] Separate orchestration concerns into API/worker layers per clean architecture. (TASK-017)

### API Endpoints (CRITICAL - unblocks frontend migration)
- [x] Implement `/v1/generations` endpoints: (TASK-018)
  - POST /v1/generations - Create generation request with selfie upload (multipart/form-data), returns job ID, queues background work
  - GET /v1/generations - List user's generation requests with status/pagination
  - GET /v1/generations/:id - Get specific generation with status/results
- [ ] Implement `/v1/friends` endpoints:
  - POST /v1/friends - Send friend request
  - GET /v1/friends - List friends with status filtering (pending/accepted/blocked)
  - PUT /v1/friends/:id/accept - Accept friend request
  - PUT /v1/friends/:id/reject - Reject friend request
  - DELETE /v1/friends/:id - Remove friend/cancel request
- [ ] Implement `/v1/images` endpoints:
  - GET /v1/images/:id - Retrieve generated image with signed URL
  - GET /v1/images/:id/participants - List participants for multi-user generation
- [ ] Implement `/v1/models` endpoints:
  - GET /v1/models - List available model variants with settings
  - GET /v1/models/:id - Get specific model configuration
- [ ] Implement `/v1/profile` endpoints:
  - GET /v1/profile - Get current user profile
  - PUT /v1/profile - Update profile fields (username, display_name, avatar_url)

### Background Processing (CRITICAL - needed for async generation)
- [x] Integrate queue worker (QStash or Supabase Queues) for asynchronous model execution. (TASK-018)
- [x] Implement job processor that consumes generation requests and calls model provider. (TASK-018)
- [x] Add job status tracking with database updates to `generation_requests` table. (TASK-018)
- [x] Implement retry logic and failure handling for model API calls. (TASK-018)

### API Client Generation (HIGH - unblocks frontend integration)
- [ ] Generate TypeScript client from OpenAPI spec for frontend consumption.
- [ ] Publish client to `packages/api-client` or integrate into build pipeline.
- [ ] Add client to `@fall-activities/types` or separate package.

### Storage & Media (HIGH - needed for image handling)
- [x] Implement Supabase Storage integration with signed URL generation. (TASK-014)
- [x] Add StorageService with upload/delete/list methods and image validation (size/type/dimensions). (TASK-014)
- [x] Implement automatic purge for expired `profile_photos`. (TASK-014)
- [x] Configure storage buckets (profile-photos, generated-images) with RLS policies. (TASK-014)
- [ ] Add image upload endpoints in API (integrate StorageService into `/v1/profile/photos`).

### Additional Backend Features
- [ ] Implement rate limiting middleware (Upstash Redis + Hono).
- [ ] Add request logging with structured logs (pino).
- [ ] Add load test script (k6) targeting `/generations` peak usage scenarios.
- [ ] Implement OpenTelemetry metrics for Honeycomb/Grafana Cloud.

## Frontend (Web) - Phase 3 Migration

### Infrastructure Setup (HIGH - unblocks all frontend work)
- [ ] Install and configure TanStack Query for data fetching.
- [ ] Generate typed API client from Hono OpenAPI spec.
- [ ] Create API client hooks/queries in shared location (e.g., `apps/web/src/lib/api`).
- [ ] Build feature flag utility backed by Supabase config values.

### Migrate Generation Flow (HIGH - core feature)
- [ ] Replace direct Supabase calls in `/generate` with API client using `/v1/generations`.
- [ ] Refactor generator flow into multi-step wizard with shared state machine (React Hook Form/XState).
- [ ] Update to use async job pattern: selfie upload → submit → poll status → show result.
- [ ] Implement selfie capture/upload as part of POST /v1/generations request (multipart/form-data).
- [ ] Remove server actions, use client-side API calls with TanStack Query.

### Migrate Gallery (HIGH - core feature)
- [ ] Update `/generated-images` page to consume `/v1/generations` API with pagination.
- [ ] Replace direct Supabase image URLs with signed URLs from `/v1/images/:id`.
- [ ] Implement polling/SSE for in-progress generations.
- [ ] Add optimistic updates for better UX.

### Migrate Friends Flow (MEDIUM)
- [ ] Replace `/friends` page Supabase calls with `/v1/friends` API.
- [ ] Implement friend search/add UI connected to new API endpoints.
- [ ] Add friend request management (accept/reject/cancel).
- [ ] Include optimistic updates and offline guards.

### Migrate Profile (MEDIUM)
- [ ] Update `/profile` page to use `/v1/profile` API endpoints.
- [ ] Implement profile field editing (username, display_name, avatar_url).
- [ ] Replace server actions with API client calls.

### Remove Legacy Code (MEDIUM - cleanup)
- [ ] Remove direct Supabase client usage from client components.
- [ ] Remove server actions that duplicate API functionality.
- [ ] Clean up unused hooks and utilities.

### Testing (MEDIUM)
- [ ] Add Playwright tests covering capture → generate → gallery view.
- [ ] Add tests for friend management flows.
- [ ] Test offline/error scenarios with API client.

## Testing & Tooling - Phase 4

### Unit Testing
- [x] Configure Vitest for API (done in TASK-009).
- [ ] Configure Vitest for `packages/core` with domain logic tests.
- [ ] Configure Vitest for `apps/web` components.
- [ ] Target ≥70% coverage on `packages/core`, ≥80% on API.

### Integration Testing
- [ ] Set up Testing Library for React component tests.
- [ ] Set up MSW (Mock Service Worker) for API mocking in tests.
- [ ] Add contract tests (zod validation) ensuring API/client alignment.

### End-to-End Testing
- [ ] Set up Playwright for E2E testing.
- [ ] Write critical user journey tests: capture → generate → gallery view.
- [ ] Write friend management E2E tests.
- [ ] Schedule nightly smoke test runs.

### Load Testing
- [ ] Create k6 or Artillery scripts for `/generations` endpoint.
- [ ] Define load test scenarios (2000 DAU baseline).
- [ ] Document results and scaling recommendations.

### CI/CD Pipeline
- [ ] Update GitHub Actions with Turborepo caching for monorepo.
- [ ] Add parallel jobs: lint, test, build for each workspace.
- [ ] Block merges without passing pipeline.
- [ ] Add preview environment deployments for PRs.
- [ ] Track coverage thresholds in CI reports.

### Code Quality
- [ ] Establish Prettier or ESLint formatting commands (decide before heavy refactor).
- [ ] Add pre-commit hooks for formatting and linting.

## Deployment & Ops - Phase 4

### Infrastructure as Code
- [ ] Author infrastructure plan (Terraform/Pulumi) for API hosting + Supabase connection pooling.
- [ ] Define deployment targets: Fly.io, Vercel Edge, or Cloudflare Workers for Hono API.
- [ ] Set up blue/green deployment strategy with automated rollback.
- [ ] Configure preview environments for PR testing.

### CDN & Asset Delivery
- [ ] Configure CDN (Cloudflare) for static assets and Next.js pages.
- [ ] Set up CDN for generated images with cache invalidation.
- [ ] Optimize image delivery with compression and WebP support.

### Observability & Monitoring
- [x] Enable Sentry for error tracking (TASK-008).
- [ ] Set up observability dashboards (latency, queue depth, model failures).
- [ ] Implement structured logging with pino for request tracing.
- [ ] Add OpenTelemetry metrics to Honeycomb or Grafana Cloud.
- [ ] Define alert thresholds and paging rules.
- [ ] Integrate alerting with Slack/PagerDuty.

### Incident Management
- [ ] Document incident response runbook in `docs/operations.md`.
- [ ] Define DR (Disaster Recovery) strategy and backup procedures.
- [ ] Create runbooks for common failure scenarios (queue backup, model API outages).
- [ ] Establish on-call rotation and escalation policies.

## Growth & Product Features - Phase 5

### Analytics & Tracking
- [ ] Stand up growth analytics dashboards (Mixpanel/Amplitude).
- [ ] Track key metrics: invites sent, generation success rate, retention, DAU/MAU.
- [ ] Implement event tracking for user journeys.
- [ ] Set up funnel analysis for conversion optimization.

### Viral Growth Loops
- [ ] Build share links for generated images (with attribution).
- [ ] Implement friend invitation system with referral tracking.
- [ ] Add streak prompts and engagement notifications.
- [ ] Design lightweight notification system (push/email).

### Beta Program
- [ ] Plan closed beta user recruitment.
- [ ] Set up feedback collection mechanisms.
- [ ] Establish UX testing and iteration process.
- [ ] Track funnel drop-offs and polish weak points.

### Security Review
- [ ] Conduct security review (OWASP ASVS checklist).
- [ ] Implement security remediation items.
- [ ] Perform penetration testing.
- [ ] Document security policies and procedures.

## React Native Prep - Phase 6

### Planning & Architecture
- [ ] Evaluate shared UI approach (React Native Web vs platform-specific components).
- [ ] Identify native module requirements (camera, file storage) and libraries.
- [ ] Draft Expo project structure and dependency list.
- [ ] List parity checkpoints between web and native for GA.
- [ ] Plan state management approach (extract state machines from web with XState/Zustand).

### Bootstrap Native App
- [ ] Create `apps/native` Expo project in monorepo.
- [ ] Share config and domain logic from `packages/core`.
- [ ] Integrate Clerk React Native SDK for authentication.
- [ ] Set up Supabase client for React Native.
- [ ] Configure TanStack Query for data fetching (reuse web hooks where possible).

### Core Screens (Parity with Web)
- [ ] Build Capture screen with camera functionality.
- [ ] Build Friend Picker screen for multi-user generations.
- [ ] Build Gallery screen showing generation history.
- [ ] Build Profile screen with photo management.

### CI/CD & Distribution
- [ ] Establish mobile CI with EAS (Expo Application Services).
- [ ] Set up Fastlane for iOS/Android automation.
- [ ] Configure TestFlight for iOS beta distribution.
- [ ] Plan gradual rollout strategy with performance monitoring.
- [ ] Maintain unified feature flags via Supabase config or LaunchDarkly.
