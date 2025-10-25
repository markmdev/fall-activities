# Conventions

## Commit Style
- Use imperative mood (`TASK-010 add friend invitation banner`).
- Prefix commits with the task ID when applicable.
- Keep subject lines ≤ 72 characters; add concise bodies for context or follow-ups.
- Avoid emoji and merge commits; squash merge via GitHub if multiple commits remain.

## Pull Request Template
```
## Summary
- What changed?
- Why now?

## Testing
- [ ] pnpm lint
- [ ] pnpm test
- [ ] pnpm build
- [ ] Other (describe)

## Screenshots / Evidence
- N/A or attach images/GIFs/output.

## Checklist
- [ ] Linked task folder: agent-work/tasks/TASK-###/
- [ ] Updated docs or TODOs if behavior changed
- [ ] Added follow-up issues (if needed)
```

## Git & GitHub Workflow
- Worktree already exists for each task; stay on the provided branch (e.g., `task-###-slug`).
- Preferred commands:
  - `git status` (ensure only intended files appear)
  - `git add <files>`
  - `git commit -m "TASK-### short summary"`
  - `git push origin HEAD`
  - `gh pr create --base main --head <branch> --title "TASK-### …" --body-file agent-work/tasks/TASK-###/notes.md`
- Avoid `git commit --amend`, `git push --force`, or rewriting history unless the CTO instructs you to.
- Reviewers should stage their `review.md`/`notes.md` updates in a dedicated commit (e.g., `TASK-### review notes`) and run `git push origin HEAD` after recording feedback.

## Code Style
- TypeScript/React with strict ESLint rules; no untyped `any`.
- TailwindCSS for styling; prefer utility classes and component variants.
- Fonts currently rely on Tailwind’s system `font-sans`; avoid `next/font` or remote downloads until we self-host assets.
- Keep modules small and feature-scoped; colocate hooks and components under `apps/web/src`.
- Server code (Supabase/Hono) belongs under `apps/api` (when introduced) or shared packages.
- Favor pure functions and explicit return types; document edge cases with short comments.

## Task Scaffolding
- Create the task folder from the template (copy `agent-work/tasks/TASK-000-template` and customize the YAML/notes).
- Run `./taskctl.sh publish TASK-### [slug]` from a clean `main` branch to commit the folder, push to origin, and spin up a worktree/branch (`task-###-slug` by default).
- The script automatically copies any `.env*` files into the worktree so local secrets stay available.
- Keeping task metadata on `main` ensures all worktrees and CI environments share the same context.

## Testing Strategy
- Run `pnpm lint` on every branch (blocking).
- Unit/integration tests: add or update `*.test.ts(x)` when touching logic; execute via `pnpm test` (Vitest once configured).
- End-to-end: Playwright suite (TBD) must pass before release branches merge.
- Manual QA: document in task notes when automated coverage is missing.

## Branching & Releases
- Feature branches named `task-###-short-description`.
- Keep branches short-lived; open PRs early for visibility.
- Main branch is always releasable; rely on feature flags for incomplete functionality.

## Documentation
- Update `docs/` or `project.yaml` when architecture, commands, or dependencies change.
- Record significant product/tech decisions in `memory.jsonl`.
- Maintain task artifacts in `agent-work/tasks/TASK-###/`.
