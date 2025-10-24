# TASK-001 — Adopt pnpm Workspace + Turborepo Skeleton

## Context
- Phase 1 of the roadmap requires a pnpm-based monorepo to host `apps/*` and `packages/*`.
- Current repo is npm-based; no workspace partitioning yet.
- We need this foundation before backend/front-end refactors to avoid double-migration.

## Requirements
- [ ] Replace npm scripts with pnpm equivalents and ensure `pnpm-lock.yaml` is generated.
- [ ] Introduce Turborepo config enabling `apps/web` (existing Next.js app) and placeholder packages.
- [ ] Update tooling docs (`README.md`, `AGENTS.md`, `work/shared.md`) to reflect pnpm usage.
- [ ] CI scripts (if any) adjusted to run `pnpm install && pnpm run <script>`.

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
- `pnpm install` completes without warnings; lockfile committed.
- `pnpm turbo run lint` (or fallback `pnpm lint`) passes.
- `pnpm turbo run dev --filter web` starts the Next.js app (manual verification).
- Document commands run in Discussion Log.

## Timeline & Ownership
- Owner: _implementation agent_
- Target completion: End of current sprint

## Discussion Log
- _Implementation notes, progress updates, blockers, and QA results go here._
