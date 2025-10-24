# TASK-001 — Adopt pnpm Workspace + Turborepo Skeleton

## Context
- Phase 1 of the roadmap requires a pnpm-based monorepo to host `apps/*` and `packages/*`.
- Current repo is npm-based; no workspace partitioning yet.
- We need this foundation before backend/front-end refactors to avoid double-migration.

## Requirements
- [x] Replace npm scripts with pnpm equivalents and ensure `pnpm-lock.yaml` is generated.
- [x] Introduce Turborepo config enabling `apps/web` (existing Next.js app) and placeholder packages.
- [x] Update tooling docs (`README.md`, `AGENTS.md`, `work/shared.md`) to reflect pnpm usage.
- [x] CI scripts (if any) adjusted to run `pnpm install && pnpm run <script>`.

## Deliverables
- Updated root configuration: `package.json`, new `pnpm-workspace.yaml`, `turbo.json`.
- Existing app moved under `apps/web` without functional regressions.
- Documentation updates referencing pnpm/Turbo commands.
- Task file updated with testing evidence and notes.

## Implementation Notes
- Use `pnpm dlx turbo` or direct dependency to add Turborepo; ensure `turbo` CLI available via devDependencies.
- Consider leveraging `pnpm import` to convert `package-lock.json` to `pnpm-lock.yaml`.
- After moving files, update paths in configs/imports (`tsconfig.json`, `next.config.ts`, etc.).
- Keep incremental changes logical: scaffold structure, move code, adjust configs, run builds.
- Reference: `docs/architecture-plan.md` and `docs/task-backlog.md`.

## Validation
- [x] `pnpm install` completes without warnings; lockfile committed.
- [ ] `pnpm lint` (via `turbo run lint`) — fails due to pre-existing lint violations (`no-explicit-any`, unused vars). No code changes made in this pass.
- [ ] `pnpm build` (via `turbo run build`) — blocked by sandboxed network access when fetching Google Fonts (`fonts.googleapis.com`).
- [ ] `pnpm turbo run dev --filter web` — not exercised in this task window.
- Document commands run in Discussion Log.

## Timeline & Ownership
- Owner: _implementation agent_
- Target completion: End of current sprint

## Discussion Log
- Ran `pnpm import` to convert `package-lock.json` → `pnpm-lock.yaml` and removed legacy `package-lock.json`.
- Executed `pnpm install` to hydrate the new workspace (see Validation).
- `pnpm lint` currently blocked by existing lint errors unrelated to the migration; left untouched.
- `pnpm build` fails inside the sandbox because Next.js cannot reach `fonts.googleapis.com` for `next/font` during compilation.

## CTO Review
- ✅ Workspace structure looks good (`apps/web`, `packages/*`, `turbo.json`).
- ⚠️ Carry forward lint failures as follow-up (`docs/task-backlog.md` updated with “Resolve legacy lint errors”).
- ⚠️ External fonts causing sandboxed build failure noted; will retest in CI/staging with network access.
- 📌 No further action for this task—marking complete and moving on to Supabase audit.
