# Agent Operations Guide

This guide explains how to work with the multi-agent development framework as a human operator.

## Repository Structure
- `agent-work/tasks/TASK-###/`: Per-task folders containing the YAML brief, executor notes, patch diff, and reviewer summary.
- `conventions.md`: Project-wide rules for commits, PRs, style, and testing.
- `project.yaml`: Ground-truth metadata (apps, packages, commands, deployment targets).
- `workspace.map.json`: Quick reference for key directories and configs.
- `memory.jsonl`: CTO-curated decision log (read-only for everyone else).
- `prompts/`: System prompts for CTO, executor, and reviewer agents.
- `agentctl.sh`: Command-line helper for launching agents with the right context.
- `taskctl.sh`: Utility to scaffold tasks, commit them to `main`, and spin up worktrees.

## Creating Tasks & Worktrees
1. Copy `agent-work/tasks/TASK-000-template` to the new task folder and customize the YAML/notes.
2. From a clean `main`, run:
   ```
   ./taskctl.sh publish TASK-00X [slug]
   ```
   This commits the folder to `main`, pushes to origin, and creates a worktree at `../task-00x-task-title`.  
   All `.env*` files in the source repo are copied into the new worktree automatically for convenience.
3. `cd` into the worktree before launching the executor so branches stay isolated.

## Running Agents
All commands are executed from the repo root.

### Launch CTO Session
```
./agentctl.sh cto codex
```
Loads the CTO prompt along with project snapshot, backlog, and memory log. Use this when authoring new tasks, updating docs, or reviewing overall progress.

### Launch Executor Session
```
./agentctl.sh execute TASK-00X codex
```
Loads the executor prompt plus the task brief and notes. The executor will:
- Work inside the pre-created branch/worktree (`task-00x-*`).
- Update `notes.md`, `patch.diff`, and status fields in the YAML file.
- Run validation commands and open a PR.
- Use `git push origin HEAD` followed by `gh pr create --base main --head <branch> --title "TASK-### …" --body-file agent-work/tasks/TASK-###/notes.md`.

### Launch Reviewer Session
```
./agentctl.sh review TASK-00X codex
```
Loads the reviewer prompt, task brief, notes, patch diff, and checklist. The reviewer:
- Checks out the PR branch.
- Runs lint/tests/build commands.
- Records findings in `review.md` and comments on the PR.

## Task Lifecycle (Human Overview)
1. **Plan**: CTO creates a task folder from the template, filling in `TASK-###.yaml`.
2. **Execute**: Executor agent (or human) implements changes, updates task artifacts, and opens a PR.
3. **Review**: Reviewer agent verifies the work and documents results.
4. **Merge**: CTO performs the final review, updates `memory.jsonl` if needed, and a human merges the PR.

## Maintenance Tips
- Keep `conventions.md`, `project.yaml`, and `workspace.map.json` up to date as the stack evolves.
- Archive old task folders only after merge to preserve history.
- If agents need additional context, add links or references to the YAML brief rather than editing prompts directly.
- When introducing new tooling, update this guide and the prompts so agents remain aligned.

For quick orientation, start with `project.yaml` and `docs/task-backlog.md`, then inspect the relevant task folder under `agent-work/tasks/`.
