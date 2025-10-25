# Agent Collaboration Workflow

## Goals
- Keep you (CTO) focused on strategy, reviews, and hand-offs rather than raw implementation.
- Provide isolated task briefs for specialist agents to execute without exporting full repo context.
- Maintain a durable paper trail of decisions, iterations, and QA notes.

## Folder Layout
- `agent-work/`: Workspace root for multi-agent execution.
  - `agent-work/review-checklist.md`: Reviewer agent rubric.
  - `agent-work/tasks/TASK-###/`: Per-task folder containing:
    - `TASK-###.yaml` — authoritative brief/acceptance criteria.
    - `notes.md` — executor log (decisions, blockers, outcome).
    - `patch.diff` — unified diff produced by executor.
    - `review.md` — reviewer feedback and verdict.
- `docs/`: Long-lived documentation (architecture, roadmap, backlog) owned by the CTO agent.

## Task Lifecycle
1. **Author Brief**  
   - Create `agent-work/tasks/TASK-###/TASK-###.yaml` (incrementing ID).  
   - Include context, requirements, deliverables, validation steps, owner, and references.
2. **Assign**  
   - Share the task directory with an executor agent; they touch only the declared code paths.
3. **Implementation Agent Execution**  
   - Work in a dedicated git branch (`task-###-*`).  
   - Update `notes.md` with approach summary, code paths, testing evidence, open questions, and final outcome.  
   - Capture resulting diff in `patch.diff` (post-format, pre-commit state).  
   - Keep changes scoped to requirements; escalate blockers in the task file.
   - When wrapping up, add an **Outcome** section in `notes.md`, update checklist statuses in the YAML if needed, and open a PR.
4. **Review Loop**  
   - Reviewer agent checks out the branch, runs required commands, records findings in `review.md`, and comments on the PR (signed).
   - CTO agent performs final review, updates backlog/memory if needed, and either requests changes or approves.
5. **Merge & Archive**  
   - After final approval, the human operator merges the PR, updates `memory.jsonl` when new insights emerge, and closes the task by marking it `completed` in the YAML.  
   - Archive artifacts as needed; keep folder for audit trail.

## Shared Instructions (Recommended Defaults)
- Start every task with a short rationale before diving into code.
- Reference files with relative paths and line markers (`src/...:42`).
- Prefer `pnpm` commands (once adopted) and record any command outputs that influence decisions.
- Note tests run and outcomes; if tests cannot be executed, document why and proposed mitigations.
- Keep responses concise; use bullet lists for clarity; avoid raw command dumps.
- Follow the git workflow defined in `conventions.md` (branch per task, sync with `origin/main`, focused commits).

## Naming Conventions
- Task IDs: `TASK-001`, `TASK-002`, etc.  
- Branch suggestions (if needed): `task-001-remove-feed`.
- Commit messages should match roadmap items when possible (`TASK-001 remove feed route`).

## Maintenance
- Keep `conventions.md` current as processes evolve.  
- Update `prompts/*-agent.md` if role guidance evolves.
- Refresh `project.yaml`, `workspace.map.json`, and `memory.jsonl` as the source of truth changes.
