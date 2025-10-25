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
| `API_SESSION_SECRET` (planned) | TBD | Server | `apps/api` (Hono session signing) | Generate via `openssl rand -hex 32` when API scaffolds |
| `QSTASH_TOKEN` (planned) | TBD | Server | `apps/api` queue workers | Upstash dashboard once background jobs are enabled |
| `SENTRY_DSN` (planned) | TBD | Server | Observability instrumentation | Sentry project settings once monitoring is added |

- The Supabase anon/public keys appear twice (client + server) because Next.js needs separate copies for SSR and browser clients.
- Keep the service-role key (`SUPABASE_SERVICE_ROLE_KEY`) restricted to server environments; never expose it to client bundles.
- Planned variables are placeholders until the Hono API lands. Confirm final names during scaffolding.

## Handling Policies

### Local Development
- Create `.env.local` in the repo root and copy the template from `.env.example`.
- Do **not** commit `.env.local`—the root `.gitignore` already protects it.
- When switching between feature branches, confirm environment values still match the current Supabase and Clerk instances.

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
- When rotating, test the webhook route (`/api/webhooks/clerk`) with Clerk’s resend feature to confirm the new secret works.

### Model Provider Keys
- `GOOGLE_GENAI_API_KEY` lives in Google AI Studio → API Keys. Restrict the key to the intended project where possible.
- Rotate keys periodically (recommended quarterly) or when a leak is suspected. Update all environments and redeploy the app.
- For future model providers (Flux, etc.), add their keys to `.env.example` and expand the matrix here.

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
