---
description: Display current task status and progress across all active tasks
---

Display comprehensive task status for: $ARGUMENTS (or all tasks if no argument provided)

## Instructions

### If specific task ID provided ($1 matches TASK-###):
1. Read the task YAML at `agent-work/tasks/$1/$1.yaml`
2. Check git branch status for task worktree
3. Look for associated PR using `gh pr list --head task-$1-*`
4. Display detailed status including:
   - Task title and current status
   - Requirements progress (done/in-progress/todo/blocked)
   - Validation status from notes.md if available
   - PR status and URL if exists
   - Review status from review.md if available

### If no argument or "all":
1. Scan `agent-work/tasks/` for all TASK-### folders
2. For each task, extract from YAML:
   - ID, title, and status
   - Requirements completion percentage
   - Last modified timestamp
3. Check for associated PRs
4. Display summary table

## Output Format for Single Task

```
TASK-###: [Title]
Status: [pending|in-progress|review|completed|changes-requested]
Branch: task-###-[slug] (ahead by X commits)
PR: #123 (Open/Merged) - URL

Requirements Progress:
✅ R1: [Description] (done)
🔄 R2: [Description] (in-progress)
⏳ R3: [Description] (todo)
🚫 R4: [Description] (blocked)

Validation Status:
- pnpm lint: ✅ Passed
- pnpm test: ❌ Failed (see notes.md)
- pnpm build: ⏳ Not run

Review Status: [If review.md exists]
Verdict: [APPROVED/CHANGES REQUESTED/BLOCKED]

Last Updated: [timestamp]
```

## Output Format for All Tasks

```
Task Overview (8 tasks total)

| ID       | Title                          | Status       | Progress | PR  | Updated    |
|----------|--------------------------------|--------------|----------|-----|------------|
| TASK-001 | Adopt pnpm and Turborepo       | completed    | 100%     | #1  | 2024-10-24 |
| TASK-002 | Supabase schema audit          | in-progress  | 60%      | #2  | 2024-10-24 |
| TASK-003 | Resolve lint errors            | review       | 100%     | #3  | 2024-10-24 |
| ...      | ...                            | ...          | ...      | ... | ...        |

Summary:
- Completed: 3
- In Progress: 2
- In Review: 1
- Pending: 2
- Blocked: 0
```

## Additional Checks

1. Identify any tasks with conflicting status (e.g., marked complete but PR still open)
2. Flag tasks that have been in-progress for >7 days
3. Highlight any blocked tasks requiring attention
4. Check for tasks missing required artifacts

Provide actionable suggestions based on findings.