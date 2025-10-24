# TASK-003 — Resolve Legacy Lint Errors

## Context
- `pnpm lint` currently fails because of pre-existing violations (e.g., `no-explicit-any`, unused variables, stale imports).
- Cleaning these up now keeps CI simple and prevents false negatives as we refactor.
- This task is scoped to lint fixes only—no functional changes beyond what’s required to satisfy the rules.

## Requirements
- [ ] Run `pnpm lint` (or `pnpm --filter web lint`) and capture the current error list in the Discussion Log.
- [ ] Address each violation with the minimal TypeScript/Tailwind updates needed (prefer strengthening types over suppressing rules).
- [ ] Avoid introducing `eslint-disable` unless there’s a strong, documented rationale.
- [ ] Re-run `pnpm lint` and confirm a clean exit code.
- [ ] Note any remaining violations that require broader refactors and create follow-up TODOs if deferring.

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
- _Populate with lint output, fixes, test commands, and reviewer feedback._
