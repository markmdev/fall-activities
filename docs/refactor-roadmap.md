# Refactor Roadmap

## Phase 0 — Discovery
- Audit current Next.js routes/components; mark features to sunset (`feed`, comments, likes).
- Export existing Supabase schema, confirm data needed for friends and generation history.
- Inventory model integrations, secrets, and scripts; deprecate unused prompts.
- Decide hosting targets (Vercel for web, Fly.io/Cloudflare for Hono) and observability stack.
- Align on KPIs for private beta (conversion, generation success rate, latency).

## Phase 1 — Monorepo Foundation
- Introduce Turborepo with pnpm workspaces; migrate existing web app into `apps/web`.
- Set up shared `packages/types`, `packages/config`, `packages/core` with TypeScript project references.
- Configure linting, formatting, testing scripts at root (`turbo lint`, `turbo test`, `turbo build`).
- Update CI to use pnpm caching and turborepo pipelines.
- Document workspace commands in `README` and `AGENTS.md`.

## Phase 2 — Backend Rebuild with Hono
- Scaffold `apps/api` with Hono, Supabase client, and Clerk token verification middleware.
- Model persistence: design DB tables (`generation_requests`, `generated_images`, `friend_edges`, `model_variants`).
- Implement core endpoints: `POST /generations/single`, `POST /generations/multi`, `GET /generations`, `POST /friends`, `GET /friends`.
- Add background queue worker for model execution (QStash/Supabase Queue) with provider abstraction.
- Generate OpenAPI schema + typed client for frontend consumption.
- Set up integration tests (Vitest + Supertest) and load test baselines.

## Phase 3 — Web App Refactor
- ✅ Remove legacy feed/social components; purge routes and hooks using likes/comments. (TASK-007)
- Rebuild generate flow using TanStack Query, React Hook Form/XState for step orchestration.
- Implement friend management UI tied to new API; include optimistic updates and offline guards.
- Update gallery (`generated-images`) to consume API pagination and signed URLs.
- Add telemetry (Sentry, PostHog) and feature flags via Supabase config.
- Harden auth flows: ensure server actions replaced with API calls guarded by RLS.

## Phase 4 — Quality & Ops
- Author unit tests for core utilities/providers; target ≥70% coverage on `packages/core`.
- Write Playwright regression suite (capture, generate, view gallery, add friend).
- Configure GitHub Actions CI/CD, preview environments, and infrastructure-as-code templates (Terraform or Pulumi).
- Implement rate limiting, request logging, and alerting thresholds.
- Run k6 load tests simulating 2k DAU traffic; document results and scaling plan.

## Phase 5 — Launch Acceleration
- Conduct security review (OWASP ASVS checklist) and implement remediation.
- Stand up growth analytics dashboards (Mixpanel/Amplitude) tracking invites, generation success, retention.
- Build viral loops: share links, friend invites, streak prompts, and lightweight notifications.
- Pilot with closed beta users; capture feedback, iterate on UX polish and funnel drop-offs.

## Phase 6 — React Native Kickoff
- Bootstrap Expo app in `apps/native`, share config and domain logic from `packages/core`.
- Build core screens (Capture, Friend Picker, Gallery) with parity to web.
- Integrate Clerk RN SDK, Supabase client, and TanStack Query.
- Establish mobile CI (EAS, Fastlane) and deployment pipeline.
- Plan gradual rollout (TestFlight), capturing performance metrics and crash reports.
