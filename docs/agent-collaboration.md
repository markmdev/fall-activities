# Agent Collaboration Workflow

## Goals
- Keep you (CTO) focused on strategy, reviews, and hand-offs rather than raw implementation.
- Provide isolated task briefs for specialist agents to execute without exporting full repo context.
- Maintain a durable paper trail of decisions, iterations, and QA notes.

## Folder Layout
- `work/`: Workspace root for in-flight efforts.
  - `work/shared.md`: Live instructions and norms for all contributing agents.
  - `work/tasks/TASK-###.md`: Individual task briefs and execution logs.
- `docs/`: Long-lived documentation (architecture, roadmap, backlog) owned by the CTO agent.

## Task Lifecycle
1. **Author Brief**  
   - Create `work/tasks/TASK-###.md` (incrementing ID).  
   - Include context, acceptance criteria, dependencies, deliverables, validation steps, and owner.
2. **Assign**  
   - Share the task file with an implementation agent; they work only inside that file and referenced code paths.
3. **Implementation Agent Execution**  
   - Update the task file with approach summary, code diffs touched, testing evidence, and open questions.  
   - Keep changes scoped to requirements; escalate blockers in the task file.
   - When wrapping up, add an “Outcome & Next Steps” section summarizing results, validation status, and any remaining risks before tagging for review.
4. **Review Loop**  
   - CTO agent reviews code, records feedback directly in the same task file, iterates until acceptance criteria met.
5. **Close**  
   - When satisfied, mark the checklist as complete, note remaining risks/follow-ups, and cross-link to roadmap/backlog.

## Shared Instructions (Recommended Defaults)
- Start every task with a short rationale before diving into code.
- Reference files with relative paths and line markers (`src/...:42`).
- Prefer `pnpm` commands (once adopted) and record any command outputs that influence decisions.
- Note tests run and outcomes; if tests cannot be executed, document why and proposed mitigations.
- Keep responses concise; use bullet lists for clarity; avoid raw command dumps.
- Follow the Git workflow defined in `work/shared.md` (branch per task, sync with `origin/main`, focused commits).

## Naming Conventions
- Task IDs: `TASK-001`, `TASK-002`, etc.  
- Branch suggestions (if needed): `task-001-remove-feed`.
- Commit messages should match roadmap items when possible (`TASK-001 remove feed route`).

## Maintenance
- Update `work/shared.md` whenever processes or conventions change.  
- Archive completed task files by moving them to `work/archive/` after merge; keep references in the backlog.
