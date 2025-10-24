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

## Shared Model Orchestration
- Define `ImageGenerationProvider` interface in `packages/core` with methods like `generateSingle`, `generateComposite`.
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
