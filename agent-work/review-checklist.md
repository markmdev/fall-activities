# Review Checklist

- [ ] Confirm branch is up to date with `origin/main` (fast-forward merge).
- [ ] Review task brief (`TASK-XYZ.yaml`) to understand scope and requirements.
- [ ] Inspect code changes via `git diff origin/main...HEAD` for unintended changes.
- [ ] Run required automated checks (`pnpm lint`, `pnpm test`, `pnpm build`) unless documented as infeasible.
- [ ] Validate security-sensitive code (auth, storage, secrets) for regressions.
- [ ] Ensure docs/templates updated when behavior changes.
- [ ] Confirm task YAML (`TASK-###.yaml`) status and requirement checkboxes reflect current state.
- [ ] Verify task `notes.md` includes outcome summary and validation results.
- [ ] Record findings and verdict in `review.md`, then comment on the PR.
- [ ] Avoid rewriting git history (no commits, pushes, or rebases); focus on review deliverables only.
- [ ] If `review.md` or `notes.md` were modified, commit them with a descriptive message (e.g., `TASK-### review notes`) and `git push origin HEAD`.
