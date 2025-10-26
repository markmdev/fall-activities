# Environment & Secrets Guide

Centralized reference for environment variables used by the Fall Activities monorepo. Keep this document in sync with `.env.example` and update it whenever new services or apps are introduced.

## Variable Matrix

| Variable | Required | Scope | Consumed In | How to Obtain / Notes |
| --- | --- | --- | --- | --- |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Yes | Client | `apps/web/src/app/layout.tsx`, `apps/web/src/middleware.ts` | Clerk Dashboard → Development instance → Publishable key |
| `CLERK_SECRET_KEY` | Yes | Server | `@clerk/nextjs/server` helpers, middleware | Clerk Dashboard → Development instance → Secret key |
| `CLERK_WEBHOOK_SECRET` | Yes (webhook) | Server | `apps/web/src/app/api/webhooks/clerk/route.ts` | Clerk Dashboard → Webhooks → Signing secret for the Fall Activities endpoint |
| `NEXT_PUBLIC_SUPABASE_PROJECT_URL` | Yes | Client | `apps/web/src/lib/supabase/client.ts` | Supabase Dashboard → Project Settings → URL |
| `NEXT_PUBLIC_SUPABASE_PUBLIC_KEY` | Yes | Client | `apps/web/src/lib/supabase/client.ts` | Supabase Dashboard → Project Settings → API → anon public key |
| `SUPABASE_PROJECT_URL` | Yes | Server | `apps/web/src/lib/supabase/server.ts`, `service.ts` | Supabase Dashboard → Project Settings → URL |
| `SUPABASE_PUBLIC_KEY` | Yes | Server | `apps/web/src/lib/supabase/server.ts` | Supabase Dashboard → Project Settings → API → anon public key |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | Server | `apps/web/src/lib/supabase/service.ts`, storage uploads | Supabase Dashboard → Project Settings → API → service_role key (keep private) |
| `GOOGLE_GENAI_API_KEY` | Yes | Server | `apps/web/src/lib/services/nano-banana.service.ts` | Google AI Studio → API Keys (Generative Language) |
| `SENTRY_DSN` | Optional | Server/Edge | API routes, route handlers, edge runtime | Sentry Dashboard → Project Settings → Client Keys (DSN) |
| `NEXT_PUBLIC_SENTRY_DSN` | Optional | Client | Browser error tracking | Sentry Dashboard → Project Settings → Client Keys (DSN) |
| `SENTRY_ENVIRONMENT` | Optional | Server/Edge | Distinguishes dev/staging/production | Set to `development`, `staging`, or `production` |
| `NEXT_PUBLIC_SENTRY_ENVIRONMENT` | Optional | Client | Mirrors server environment in browser | Set to `development`, `staging`, or `production` |
| `SENTRY_TRACES_SAMPLE_RATE` | Optional | Server/Edge | Performance tracing sample rate | Value between 0 and 1 (default: 0.1) |
| `NEXT_PUBLIC_SENTRY_TRACES_SAMPLE_RATE` | Optional | Client | Client performance tracing sample rate | Value between 0 and 1 (default: 0.1) |
| `SENTRY_AUTH_TOKEN` | Build-time | Build | Upload source maps | Sentry Settings → Auth Tokens (requires `project:releases` + `org:read`) |
| `SENTRY_ORG` | Build-time | Build | Sentry organization slug | From Sentry organization settings |
| `SENTRY_PROJECT` | Build-time | Build | Sentry project slug | From Sentry project settings |
| `API_SESSION_SECRET` (planned) | TBD | Server | `apps/api` (Hono session signing) | Generate via `openssl rand -hex 32` when API scaffolds |
| `QSTASH_TOKEN` | Yes | Server | `apps/api` QStash client for job queue | Upstash Console → QStash → API Keys → Copy token |
| `QSTASH_CURRENT_SIGNING_KEY` | Yes | Server | `apps/api` QStash signature verification | Upstash Console → QStash → Signing Keys → Current key |
| `QSTASH_NEXT_SIGNING_KEY` | Yes | Server | `apps/api` QStash signature verification | Upstash Console → QStash → Signing Keys → Next key |
| `WORKER_URL` | Yes | Server | `apps/api` Worker endpoint base URL | Production: `https://api.fall-activities.com`, Dev: `http://localhost:3001` |

- The Supabase anon/public keys appear twice (client + server) because Next.js needs separate copies for SSR and browser clients.
- Keep the service-role key (`SUPABASE_SERVICE_ROLE_KEY`) restricted to server environments; never expose it to client bundles.
- Sentry variables are optional for local development but recommended for staging and production.
- Planned variables are placeholders until the Hono API lands. Confirm final names during scaffolding.

## Handling Policies

### Local Development
- Create `.env.local` in the repo root and copy the template from `.env.example`.
- Do **not** commit `.env.local`—the root `.gitignore` already protects it.
- When switching between feature branches, confirm environment values still match the current Supabase and Clerk instances.
- Leave Sentry DSNs undefined to disable monitoring locally, or point them at a personal Sentry sandbox for debugging.

### Vercel Deployment Targets
- Configure production/staging variables in Vercel → Settings → Environment Variables.
- Use separate Clerk instances (Development vs Production) and Supabase projects per environment to avoid cross-contamination.
- After updating a secret in Vercel, trigger a redeploy so the new values reach Serverless / Edge functions.

### Supabase Secrets & Service Role
- Store the service-role key only in trusted server environments (Vercel `PRODUCTION`/`PREVIEW`, background workers).
- Rotate the service-role key via Supabase Dashboard → Project Settings → API → Regenerate service key.
- After rotation, update Vercel (and any other secret stores), then restart the deployment to refresh connections.

### Clerk Keys & Webhooks
- Rotate publishable/secret keys via Clerk Dashboard → API Keys. Update `.env.local` and Vercel immediately.
- Webhook signing secrets are regenerated per webhook endpoint. Update `CLERK_WEBHOOK_SECRET` locally and in Vercel whenever you recreate the webhook.
- When rotating, test the webhook route (`/api/webhooks/clerk`) with Clerk's resend feature to confirm the new secret works.

### Model Provider Keys
- `GOOGLE_GENAI_API_KEY` lives in Google AI Studio → API Keys. Restrict the key to the intended project where possible.
- Rotate keys periodically (recommended quarterly) or when a leak is suspected. Update all environments and redeploy the app.
- For future model providers (Flux, etc.), add their keys to `.env.example` and expand the matrix here.

### QStash Queue & Background Jobs
QStash provides the async job queue for image generation. The API creates generation requests and enqueues jobs, while the worker endpoint processes them asynchronously.

#### Local Development
- `QSTASH_TOKEN` - API token for publishing jobs to the queue
- `QSTASH_CURRENT_SIGNING_KEY` - Current signing key for webhook signature verification
- `QSTASH_NEXT_SIGNING_KEY` - Next signing key (supports zero-downtime key rotation)
- `WORKER_URL` - Base URL where worker endpoints are hosted (e.g., `http://localhost:3001`)

All keys are obtained from Upstash Console → QStash dashboard.

#### Production Setup
1. Create QStash account at console.upstash.com
2. Navigate to QStash section
3. Copy API token to `QSTASH_TOKEN`
4. Copy both signing keys (`QSTASH_CURRENT_SIGNING_KEY`, `QSTASH_NEXT_SIGNING_KEY`)
5. Set `WORKER_URL` to production API base URL (e.g., `https://api.fall-activities.com`)
6. Configure environment variables in deployment platform (Vercel, Fly.io, etc.)

#### Signature Verification
Worker endpoints use QStash signature verification to ensure requests are authentic:
- Both current and next signing keys support zero-downtime key rotation
- Requests without valid signatures are rejected with 401 Unauthorized
- Never expose signing keys to client bundles

#### Key Rotation
To rotate QStash signing keys:
1. Generate new keys in Upstash Console → QStash → Signing Keys
2. Update `QSTASH_CURRENT_SIGNING_KEY` and `QSTASH_NEXT_SIGNING_KEY` in all environments
3. Redeploy API to activate new keys
4. QStash uses both keys during transition period (zero-downtime rotation)

### Sentry Monitoring
Sentry captures both server-side and client-side errors when DSNs are present. All variables live in the deployment platform (Vercel today) and should **not** be committed to the repository.

#### Local Development
- Leave `SENTRY_DSN` / `NEXT_PUBLIC_SENTRY_DSN` undefined to disable Sentry locally.
- Optionally point both DSNs at a personal Sentry sandbox when debugging monitoring flows.
- `SENTRY_AUTH_TOKEN`, `SENTRY_ORG`, and `SENTRY_PROJECT` are not required; the build runs in dry-run mode without them.
- To experiment with different sampling rates, set `SENTRY_TRACES_SAMPLE_RATE` (server) or `NEXT_PUBLIC_SENTRY_TRACES_SAMPLE_RATE` (client) with values between `0` and `1`.

#### Staging & Production
1. Generate distinct DSNs (and searchable environments) for staging and production inside the shared Sentry project or separate projects—either approach is supported.
2. Configure the Vercel environment variables:
   - **Preview deployments**: use the staging DSN and set `SENTRY_ENVIRONMENT=staging`.
   - **Production deployments**: use the production DSN and set `SENTRY_ENVIRONMENT=production`.
   - Mirror both values to `NEXT_PUBLIC_SENTRY_DSN` and `NEXT_PUBLIC_SENTRY_ENVIRONMENT` so browser events flow into the same project.
3. Store `SENTRY_AUTH_TOKEN`, `SENTRY_ORG`, and `SENTRY_PROJECT` as production-only secrets in Vercel to enable source map uploads.
4. Audit access to the auth token; rotate it if compromised and update the secret immediately.

#### Viewing Dashboards
- Sentry project: create or choose a dedicated project (recommended slug: `fall-activities-web`).
- Dashboards default to the most recent 24 hours—adjust filters by `Environment` (`staging`, `production`) when triaging.
- Use Sentry's Performance tab sparingly; the default 0.1 sample rate keeps ingestion costs low while surfacing regressions. Increase temporarily via `SENTRY_TRACES_SAMPLE_RATE` if deeper analysis is needed.

## Rotation Checklist
1. Regenerate the secret in the provider dashboard.
2. Update local `.env.local`; restart any running dev servers.
3. Update Vercel (and other hosting providers) secrets; redeploy the environment.
4. Document the rotation in `memory.jsonl` (CTO action) if it affects production.
5. Post in team comms or task notes when rotation requires coordinated downtime.

## References
- `.env.example`: canonical template for local setup.
- `project.yaml`: snapshot of apps/packages that may introduce new environments.
- Clerk docs: https://clerk.com/docs/guides/development/clerk-environment-variables
- Supabase docs: https://supabase.com/docs/guides
- Google AI Studio: https://aistudio.google.com/app/apikey
- Sentry docs: https://docs.sentry.io/
