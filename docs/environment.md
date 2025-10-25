# Environment Configuration

This document summarizes the runtime environment variables used by the Fall Activities web app and how we manage them across environments.

## Sentry Monitoring

Sentry captures both server-side and client-side errors when DSNs are present. All variables live in the deployment platform (Vercel today) and should **not** be committed to the repository.

| Variable | Scope | Description |
| --- | --- | --- |
| `SENTRY_DSN` | Server / Edge | Primary DSN for API routes, route handlers, and edge runtime. |
| `NEXT_PUBLIC_SENTRY_DSN` | Client | Browser-visible DSN. Keep this in lock-step with `SENTRY_DSN`. |
| `SENTRY_ENVIRONMENT` | All | Distinguishes `development`, `staging`, and `production` in Sentry. |
| `NEXT_PUBLIC_SENTRY_ENVIRONMENT` | Client | Mirrors `SENTRY_ENVIRONMENT` so browser events tag the same environment. |
| `SENTRY_TRACES_SAMPLE_RATE` | Optional | Overrides the default 0.1 tracing sample rate for server/edge traces. |
| `NEXT_PUBLIC_SENTRY_TRACES_SAMPLE_RATE` | Optional | Overrides the default 0.1 tracing sample rate for browser traces. |
| `SENTRY_AUTH_TOKEN` | Build | Token with `project:releases` + `org:read` scopes for uploading source maps. |
| `SENTRY_ORG` | Build | Sentry organization slug used by the webpack plugin. |
| `SENTRY_PROJECT` | Build | Sentry project slug that receives releases and source maps. |

### Local Development

- Leave `SENTRY_DSN` / `NEXT_PUBLIC_SENTRY_DSN` undefined to disable Sentry locally.
- Optionally point both DSNs at a personal Sentry sandbox when debugging monitoring flows.
- `SENTRY_AUTH_TOKEN`, `SENTRY_ORG`, and `SENTRY_PROJECT` are not required; the build runs in dry-run mode without them.
- To experiment with different sampling rates, set `SENTRY_TRACES_SAMPLE_RATE` (server) or `NEXT_PUBLIC_SENTRY_TRACES_SAMPLE_RATE` (client) with values between `0` and `1`.

### Staging & Production

1. Generate distinct DSNs (and searchable environments) for staging and production inside the shared Sentry project or separate projects—either approach is supported.
2. Configure the Vercel environment variables:
   - **Preview deployments**: use the staging DSN and set `SENTRY_ENVIRONMENT=staging`.
   - **Production deployments**: use the production DSN and set `SENTRY_ENVIRONMENT=production`.
   - Mirror both values to `NEXT_PUBLIC_SENTRY_DSN` and `NEXT_PUBLIC_SENTRY_ENVIRONMENT` so browser events flow into the same project.
3. Store `SENTRY_AUTH_TOKEN`, `SENTRY_ORG`, and `SENTRY_PROJECT` as production-only secrets in Vercel to enable source map uploads.
4. Audit access to the auth token; rotate it if compromised and update the secret immediately.

### Viewing Dashboards

- Sentry project: create or choose a dedicated project (recommended slug: `fall-activities-web`).
- Dashboards default to the most recent 24 hours—adjust filters by `Environment` (`staging`, `production`) when triaging.
- Use Sentry's Performance tab sparingly; the default 0.1 sample rate keeps ingestion costs low while surfacing regressions. Increase temporarily via `SENTRY_TRACES_SAMPLE_RATE` if deeper analysis is needed.
