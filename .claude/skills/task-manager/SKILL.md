---
name: task-manager
description: Create, publish, and manage development tasks in the multi-agent workflow. Use when user requests creating a new task, publishing a task for execution, checking task status, or managing the task lifecycle. Handles YAML brief generation, git worktrees, folder initialization, and artifact management. Keywords - create task, new task, publish task, task status, TASK-###.
allowed-tools: Bash, Read, Write, Edit, Glob, Grep
---

# Task Manager Skill

Comprehensive task lifecycle management for the fall-activities multi-agent development framework.

## When to Use This Skill

Auto-activate when the user:
- **Requests creating a task**: "Create a task for...", "I need a task for...", "New task to..."
- **Wants to publish a task**: "Publish TASK-009", "Prepare TASK-010 for execution"
- **Asks about status**: "What's the status of TASK-009?", "Show all tasks", "Check progress"
- **Manages lifecycle**: "Initialize task", "Set up worktree"

## Quick Start

### Create Task

Command:
```bash
python .claude/skills/task-manager/scripts/create_task.py
```

Script creates:
- Folder: `agent-work/tasks/TASK-###/`
- Files: `TASK-###.yaml` (empty), `notes.md`, `review.md`

Your task:
- Fill YAML from [templates/task.yaml.template](templates/task.yaml.template)
- Details: [CREATION-GUIDE.md](CREATION-GUIDE.md)

### Publish Task

Command:
```bash
bash .claude/skills/task-manager/scripts/publish_task.sh TASK-###
```

Script executes:
- Commit to main, push to origin
- Create worktree: `../task-###-slug`
- Copy `.env*` files

Your task:
- Report worktree location to user
- Details: [PUBLISHING-GUIDE.md](PUBLISHING-GUIDE.md)

### Check Status

Commands:
```bash
python .claude/skills/task-manager/scripts/check_status.py TASK-###  # Single task
python .claude/skills/task-manager/scripts/check_status.py all       # All tasks
```

Script returns:
- Status, progress %, requirements
- Git branch, worktree, PR info

Your task:
- Format and present to user
- Details: [STATUS-GUIDE.md](STATUS-GUIDE.md)

## Task Structure

Each task lives in `agent-work/tasks/TASK-###/`:

```
agent-work/tasks/TASK-009/
├── TASK-009.yaml       # Task brief (you create)
├── notes.md            # Executor progress (executor fills)
└── review.md           # Review findings (reviewer fills)
```

## Workflow Overview

### 1. Create Task (CTO)

When user requests task:
1. Run `create_task.py` → script returns task ID
2. Fill `TASK-###.yaml` from [templates/task.yaml.template](templates/task.yaml.template)
3. Include: title, summary (context/impact/alignment), 3-6 requirements, deliverables, validation
4. See [examples/task-examples.md](examples/task-examples.md) for patterns

### 2. Publish Task (CTO)

After YAML is complete:
1. Run `publish_task.sh TASK-###`
2. Script: commits, pushes, creates worktree, copies .env
3. Report to user: worktree path, branch, next steps
4. Options: delegate to executor OR inform user to launch directly

### 3. Implement (Executor)

In task worktree:
1. Read YAML brief
2. Implement requirements, update statuses in YAML
3. Document in notes.md
4. Run validation, create PR

### 4. Validate (Reviewer)

In task worktree:
1. Review code via `git diff origin/main...HEAD`
2. Run validation
3. Document findings in review.md
4. Approve or request changes

### 5. Monitor (CTO)

Check progress:
1. Run `check_status.py TASK-###` or `check_status.py all`
2. Script returns: status, progress %, requirements, git/PR info
3. Resolve conflicts if executor/reviewer disagree
4. Make final go/no-go decision

### 6. Merge (CTO/Operator)

After approval:
1. Merge PR
2. Update task status to completed in YAML
3. Remove worktree

## Helper Scripts

### create_task.py

Command: `python .claude/skills/task-manager/scripts/create_task.py`

Input: None (auto-determines next ID)

Returns (JSON with `--json` flag):
```json
{
  "task_id": "TASK-009",
  "path": "agent-work/tasks/TASK-009",
  "files_created": ["TASK-009.yaml", "notes.md", "review.md"],
  "next_steps": "Fill in TASK-009.yaml using template"
}
```

Action required: Fill YAML from template

### publish_task.sh

Command: `bash .claude/skills/task-manager/scripts/publish_task.sh TASK-###`

Input: Task ID

Returns (JSON with `--json` flag):
```json
{
  "task_id": "TASK-009",
  "worktree_path": "../task-009-redis-caching",
  "branch": "task-009-redis-caching",
  "status": "published"
}
```

Action required: Report worktree location to user

### check_status.py

Command: `python .claude/skills/task-manager/scripts/check_status.py [TASK-###|all]`

Input: Task ID or "all"

Returns: Status, progress %, requirements, git/PR info

Action required: Format and present to user

## Task Status Values

- **pending**: Created, not yet started
- **in-progress**: Executor working on implementation
- **review**: Implementation complete, awaiting review
- **changes-requested**: Reviewer requested fixes
- **completed**: Reviewed, approved, merged
- **blocked**: Cannot proceed, waiting for resolution

Progress tracked by requirement completion: X/Y requirements done (percentage).

## Error Handling

Common issues and solutions documented in each guide:

- **Creation issues**: See [CREATION-GUIDE.md](CREATION-GUIDE.md)
- **Publishing issues**: See [PUBLISHING-GUIDE.md](PUBLISHING-GUIDE.md)
- **Status issues**: See [STATUS-GUIDE.md](STATUS-GUIDE.md)
- **Common errors**: See [ERROR-HANDLING.md](ERROR-HANDLING.md)

## Integration with Agent Workflow

**CTO (You)**:
1. Creates tasks from user requests
2. Fills YAML with strategic requirements
3. Publishes when ready
4. Monitors progress via status checks
5. Resolves conflicts and blockers
6. Makes final go/no-go decisions

**Executor Agent**:
- Works in published worktree
- Updates notes.md with progress
- Updates requirement statuses in YAML
- Creates PR

**Reviewer Agent**:
- Reviews work in worktree
- Fills review.md with findings
- Provides PR feedback
- Approves or requests changes

## Best Practices

### Task Creation
- Be specific with requirements (testable, measurable)
- Right-size: 3-6 requirements per task
- Include context (why, not just what)
- Link relevant docs and code paths
- Define clear validation criteria

### Task Publishing
- Review YAML completeness first
- Ensure clean git state (no uncommitted changes)
- Publish from main branch always
- Verify worktree created successfully

### Status Checking
- Use "all" for project overview
- Use specific ID for deep dive
- Check regularly for long-running tasks
- Monitor blockers and low-progress tasks

## Natural Language Examples

**Creating a task**:
```
"Create a task for implementing Redis caching for API responses"
"I need a new task for user authentication with Clerk"
"Make a task to refactor the ActivityCard component"
```

**Publishing a task**:
```
"Publish TASK-009"
"Prepare TASK-010 for execution"
"Set up worktree for TASK-011"
```

**Checking status**:
```
"What's the status of TASK-009?"
"Show all task statuses"
"Check progress on TASK-010"
"List in-progress tasks"
```

## Detailed Guides

For comprehensive information on each operation:

- **[CREATION-GUIDE.md](CREATION-GUIDE.md)** - Task creation process, YAML structure, guidelines, examples
- **[PUBLISHING-GUIDE.md](PUBLISHING-GUIDE.md)** - Publishing workflow, git operations, worktree management
- **[STATUS-GUIDE.md](STATUS-GUIDE.md)** - Status checking, progress tracking, interpretation
- **[ERROR-HANDLING.md](ERROR-HANDLING.md)** - Common errors, troubleshooting, solutions

Templates and examples:
- **[templates/task.yaml.template](templates/task.yaml.template)** - Complete YAML template
- **[examples/task-examples.md](examples/task-examples.md)** - Example tasks for reference

## Key Principle

**Scripts handle automation, you handle content.**

- Scripts: Create folders, commit/push, create worktrees, display status
- Skills: Provide instructions, templates, examples, guidance
- You (CTO): Create strategic requirements, make decisions, fill in content

This separation ensures reliable automation while maintaining strategic control.
