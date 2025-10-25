# Notes
- _Record progress, decisions, validation results, and blockers here._
- _End with an **Outcome** summary and PR link when ready for review._
- Reviewed TASK-005 brief and existing notes to confirm requirements.
- Swapped `next/font` Geist imports in `apps/web/src/app/layout.tsx` for Tailwind `font-sans` fallback and adjusted `globals.css` body font stack to system fonts.
- Documented the temporary system-font approach in `conventions.md`.
- Resolved build-blocking type issues in friends API route, profile page, and filters panel uncovered during validation.
- Added Clerk publishable-key fallback logic so builds succeed offline while skipping ProfileSync when only the stub key is present.
- `pnpm --filter web build` ✅
- `pnpm lint` ✅
- Removed the temporary Clerk stub key and confirmed `pnpm --filter web build` passes again using local `.env` publishable key.

**Outcome**
- Remote fonts removed in favor of system stack and stubbed Clerk key so `next/font` no longer blocks sandboxed builds.
- Type guards updated in friends API, profile page, and filters to keep `pnpm --filter web build` green.
- Tests: `pnpm lint`, `pnpm --filter web build`.
- PR: https://github.com/markmdev/fall-activities/pull/19
Ready for review.
