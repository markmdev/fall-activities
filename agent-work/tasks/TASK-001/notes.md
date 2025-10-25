## Discussion Log
- Ran `pnpm import` to convert the legacy `package-lock.json` and seeded `pnpm-lock.yaml`.
- Hydrated the workspace with `pnpm install`; validated Turbo scripts resolve.
- Documented pending lint/build issues (fonts fetch, legacy violations) for follow-up tasks.

## Outcome
- Workspace successfully migrated to pnpm/Turborepo with Next.js app in `apps/web`.
- Outstanding lint/build blockers deferred to dedicated tasks.
- Ready for review.
