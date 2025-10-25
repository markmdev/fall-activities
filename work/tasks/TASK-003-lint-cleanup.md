# TASK-003 — Resolve Legacy Lint Errors

## Context
- `pnpm lint` currently fails because of pre-existing violations (e.g., `no-explicit-any`, unused variables, stale imports).
- Cleaning these up now keeps CI simple and prevents false negatives as we refactor.
- This task is scoped to lint fixes only—no functional changes beyond what’s required to satisfy the rules.

## Requirements
- [x] Run `pnpm lint` (or `pnpm --filter web lint`) and capture the current error list in the Discussion Log.
- [x] Address each violation with the minimal TypeScript/Tailwind updates needed (prefer strengthening types over suppressing rules).
- [x] Avoid introducing `eslint-disable` unless there’s a strong, documented rationale.
- [x] Re-run `pnpm lint` and confirm a clean exit code.
- [x] Note any remaining violations that require broader refactors and create follow-up TODOs if deferring.

## Deliverables
- Commit-ready code updates resolving lint errors (primarily inside `apps/web/src/**`).
- Discussion Log entries summarizing the errors encountered, fixes applied, and confirmation run.
- If fixes expose dead code or unused files, flag them for separate removal tasks rather than deleting wholesale here.

## Implementation Notes
- Use TypeScript typings, helper extraction, or conditional guards to eliminate `any` usage.
- Remove unused imports/variables rather than blanketing with ignore rules.
- Where lint warnings highlight architectural debt, add `TODO` comments referencing future tasks.
- Keep changes per-file focused; this task should not redesign components.

## Validation
- `pnpm lint` reports success after changes.
- Spot-check the most touched files with `pnpm dev --filter web` if logic was modified.

## Timeline & Ownership
- Owner: _implementation agent_
- Target completion: ASAP (before major feature refactors)

## Discussion Log
- Captured baseline from `pnpm lint` (16 errors / 22 warnings) highlighting `no-explicit-any`, unused imports, and `react/no-unescaped-entities` across API routes, feed/friends components, profile utilities, and Supabase helpers.
- Replaced `any` usages with typed helpers sourced from Supabase-generated types (e.g., feed routes, friends API, profile update payloads, Supabase server client). Added participant parsing helpers and clarified friendship typing, filtering out null joins safely.
- Tightened client-side types for generated images by introducing `GeneratedImageWithRelations`/`GeneratedImagesFilters`; refactored the gallery client to map Supabase results without `any`, ignoring rows missing required joins.
- Cleared unused imports/variables and escaped copy that triggered `react/no-unescaped-entities`. Added minimal logging inside catch blocks to satisfy lint while preserving behavior.
- Converted async helpers (`useImageDetails`, `useLikes`) to `useCallback` to appease hook dependency warnings; swapped timeout state in `BentoGrid` for refs.
- Final validation: `pnpm lint` ✅ (no warnings promoted to errors, no outstanding violations deferred).

## Outcome & Next Steps
- Outcome: `pnpm lint` now runs clean; all legacy `any`/unused import violations resolved and type safety tightened across feed, friends, and gallery modules.
- Verification: `pnpm lint` (root) ✅.
- Follow-ups: None required—ready for review and merge.

## CTO Review
- ✅ Verified no lingering lint issues; new helper types (`GeneratedImageWithRelations`) keep gallery data well-typed.
- ⚠️ Keep note that feed/gallery still depend on soon-to-be-removed social tables—will be addressed during feature deprecation.
- 📌 Approved—merge once PR checks pass.
