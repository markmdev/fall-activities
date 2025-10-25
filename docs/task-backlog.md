# Task Backlog

## Immediate (Sprint 1)
- [x] Adopt pnpm workspace tooling (update docs and scripts).
- [x] Resolve legacy lint errors to unblock `pnpm lint` (see TASK-003).
- [x] Complete Supabase schema audit and transition plan (see TASK-002).
- [x] Spin up Turborepo scaffolding and migrate current Next.js app into `apps/web`.
- [x] Create shared `packages/types` with Supabase-generated typings. (TASK-004)
- [ ] Remove feed-related routes/components (`src/app/feed`, `FeedCard`, likes/comments hooks).
- [ ] Document environment variables and secrets needed for Clerk, Supabase, and model providers.
- [ ] Enable Sentry (or chosen APM) keys in staging environment.
- [ ] Unblock `pnpm --filter web build` by removing or stubbing Google Fonts fetch in Next.js config.

## Backend
- [ ] Scaffold Hono app (`apps/api`) with base middleware (logging, error handling, auth).
- [ ] Implement Clerk session verification and Supabase RLS policies for friends/generations.
- [ ] Design migration scripts for new tables and legacy renames (`generation_requests`, `generation_assets`, `friend_edges`, `profile_photos`, `model_variants`).
- [ ] Integrate queue worker for asynchronous model execution (QStash or Supabase Queues).
- [ ] Wrap current model provider (Gemini Nano Banana) in `ImageGenerationProvider` interface.
- [ ] Add load test script (k6) targeting `/generations` peak usage scenarios.

## Frontend (Web)
- [ ] Adopt TanStack Query, replace ad-hoc fetch calls across generate/friends/gallery pages.
- [ ] Refactor generator flow into multi-step wizard with shared state machine.
- [ ] Implement friend search/add flow connected to new API.
- [ ] Update gallery page to consume `/generations` API and signed URLs.
- [ ] Build feature flag utility backed by Supabase config values.
- [ ] Add Playwright tests covering capture → generate → gallery view.

## Testing & Tooling
- [ ] Configure Vitest for unit testing across packages and apps.
- [ ] Set up Testing Library and MSW for component/integration tests.
- [ ] Add lint/test/build tasks to GitHub Actions with Turborepo caching.
- [ ] Track coverage thresholds (≥70% core, ≥80% API) in CI.
- [ ] Establish Prettier or ESLint formatting commands (decide before heavy refactor).

## Deployment & Ops
- [ ] Author infrastructure plan (Terraform/Pulumi) for API hosting + Supabase connection pooling.
- [ ] Configure CDN for static assets and generated images.
- [ ] Define alert thresholds and paging rules; integrate with Slack/On-Call.
- [ ] Document incident response runbook and DR strategy.

## React Native Prep
- [ ] Evaluate shared UI approach (React Native Web vs platform-specific components).
- [ ] Identify native module requirements (camera, file storage) and libraries.
- [ ] Draft Expo project structure and dependency list.
- [ ] List parity checkpoints between web and native for GA.
