# Notes
- Decision: Added `@sentry/nextjs` with client init and server/edge instrumentation gated by DSN env vars; default traces sample rate 0.1 for early-stage usage.
- Decision: Server/edge initialization moved into `app/instrumentation.ts`; client config keeps DSN optional for local dev.
- Decision: `next.config.ts` now wrapped with `withSentryConfig`; source map upload stays disabled unless Sentry org/project/token env vars are all present.
- Decision: Documented Sentry DSN management in `docs/environment.md` and surfaced setup note in the project README.
- Decision: Added `global-error.tsx` to capture render errors with Sentry and give users a retry affordance.
- Note: `pnpm --filter web build` initially warned about deprecated server config; resolved by moving initialization into `instrumentation.ts` as recommended.
- Note: Relocated instrumentation to `src/instrumentation.ts` (adjacent to `app/`) so Next.js registers it without experimental flags, and `register()` now always initializes when a DSN is provided.
- Validation: `pnpm install` (pass).
- Validation: `pnpm lint` (pass).
- Validation: `pnpm --filter web build` (pass).
- Validation (rerun): `pnpm lint` (pass).
- Validation (rerun): `pnpm --filter web build` (pass).
- _End with an **Outcome** summary and PR link when the task is ready for review._

**Outcome**
- Enabled Sentry instrumentation for the web app and documented DSN management.
- Tests: `pnpm install`, `pnpm lint`, `pnpm --filter web build`.
- PR: https://github.com/markmdev/fall-activities/pull/21

Ready for review.
