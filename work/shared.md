# Shared Agent Instructions

## Environment Basics
- Use `pnpm` commands for install/build/test. Root scripts run through Turborepo (`pnpm dev`, `pnpm build`, `pnpm lint`). Scope to the web app with `pnpm --filter web <command>`.
- Never remove or rewrite files outside the scope of your assigned task unless the task brief explicitly allows it.
- Avoid destructive git commands (`reset --hard`, `clean -fd`, `push --force`) without CTO sign-off.

## Git & GitHub Workflow
- **Branch naming**: create a feature branch per task using `git switch -c task-XYZ-short-description` (match the task id, e.g., `task-003-lint-cleanup`). Keep all work for that task on the branch.
- **Syncing**: before starting and whenever you return to a branch, run `git fetch origin && git switch main && git pull --ff-only` to stay up to date, then `git switch <your-branch> && git merge --ff-only origin/main`. Rebase-only if the CTO requests it.
- **Commits**: commit early with focused messages (`TASK-003 fix lint errors in hooks`). Do not batch unrelated fixes. Include code, docs updates, and the task file changes in the same branch.
- **Testing before commit**: run the validation commands listed in your task (usually `pnpm lint`/`pnpm build`) and mention them in the task discussion log.
- **Pull requests**: when the task passes review, open a PR from your task branch to `main`, referencing the task ID and linking its markdown file. Populate the PR template with summary, validation, and screenshots if applicable.
- **One branch per task**: start a new branch once the previous task merges. Do not reuse branches across tasks to keep history clean.

## Coding Guidelines
- TypeScript first; treat `any` as a last resort and justify its use in the task file.
- Keep UI components modular; prefer Tailwind utility classes for styling.
- Route all API calls through typed clients once generated; avoid ad-hoc `fetch` wrappers.
- Document non-obvious logic with short comments. Use descriptive names instead of long explanations.

## Testing Expectations
- Run relevant unit/integration tests before handing work back. If the suite is incomplete, outline manual QA in the task log.
- Capture test commands and summarize results (pass/fail, error snippets) in the discussion section of the task file.

## Communication
- Record assumptions, trade-offs, TODOs, and open questions directly in the task file so the CTO can review asynchronously.
- Flag risky areas or follow-up work with `TODO:` comments in code and mirror them in the backlog or task file.
- If blocked, pause coding, add a “Blockers” section to the task doc with the options you considered, and wait for guidance.
- When you believe the task is complete, add a short **Outcome** paragraph summarizing what changed, reference validation results, and call out any outstanding follow-ups or risks. End with a clear “Ready for review” note.

## Delivery Checklist
- [ ] Acceptance criteria in the task brief are satisfied.
- [ ] Validation commands executed and results logged.
- [ ] Files touched listed in the task discussion log with rationale.
- [ ] Follow-up tasks captured (either backlog entry or TODO comment).
- [ ] Outcome summary with status/next steps recorded; “Ready for review” note left.
