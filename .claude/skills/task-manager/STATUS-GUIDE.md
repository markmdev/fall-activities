# Task Status Guide

Guide for checking task progress and understanding task states.

## Checking Status

### Single Task Status

```bash
python .claude/skills/task-manager/scripts/check_status.py TASK-009
```

Shows detailed status for one specific task.

### All Tasks Status

```bash
python .claude/skills/task-manager/scripts/check_status.py all
```

Shows summary for all tasks in the project.

## Status Report Format

The check_status.py script provides structured information:

### Single Task Output

```
Task: TASK-009 - Implement Redis caching for API responses
Status: in-progress
Branch: task-009-redis-caching
Worktree: ../task-009-redis-caching

Requirements Progress: 2/4 (50%)
  ✅ R1: Implement Redis caching layer - done
  ✅ R2: Add cache configuration - done
  ⏳ R3: Create tests for cache layer - in-progress
  ⬜ R4: Update API documentation - todo

Pull Request: https://github.com/owner/repo/pull/123
Last Updated: 2024-10-25 14:30:00

Notes: Implementation complete, working on tests
Review: Not yet reviewed
```

### All Tasks Output

```
=== Task Status Summary ===

Total Tasks: 8
Completed: 5
In Progress: 2
Pending: 1

TASK-005: ✅ Completed - Unblock pnpm build
TASK-006: ✅ Completed - Document environment variables
TASK-007: ✅ Completed - Retire feed and social UI
TASK-008: ✅ Completed - Enable Sentry monitoring
TASK-009: ⏳ In Progress (50%) - Implement Redis caching
TASK-010: ⏳ In Progress (25%) - Fix timeout error
TASK-011: ⬜ Pending - Refactor ActivityCard component
TASK-012: ⬜ Pending - Add user authentication
```

## Task Status Values

### Status Lifecycle

Tasks progress through these states:

```
pending → in-progress → review → completed
                ↓
          changes-requested → in-progress
```

### Status Meanings

**pending**
- Task created but not started
- YAML brief complete
- Waiting for executor assignment
- May or may not be published (worktree created)

**in-progress**
- Executor actively working on implementation
- Some requirements may be completed
- Code changes being made
- Validation may be running

**review**
- Implementation complete
- All requirements marked done
- PR created
- Awaiting reviewer evaluation

**changes-requested**
- Reviewer found issues
- Specific changes documented in review.md
- Returns to executor for fixes
- Will go back to review after fixes

**completed**
- Reviewer approved
- PR merged to main
- Task successful
- Worktree can be removed

**blocked** (special case)
- Cannot proceed due to external dependency
- Blocker documented in notes.md
- Waiting for CTO resolution
- Executor has stopped work

### Status Transitions

Valid transitions:

| From | To | Trigger |
|------|-----|---------|
| pending | in-progress | Executor starts work |
| in-progress | review | Executor completes implementation |
| in-progress | blocked | Executor hits blocker |
| review | completed | Reviewer approves |
| review | changes-requested | Reviewer finds issues |
| changes-requested | in-progress | Executor addresses feedback |
| blocked | in-progress | CTO resolves blocker |

## Requirement Status Values

Each requirement has its own status:

**todo**
- Not yet started
- Waiting for executor

**in-progress**
- Executor currently working on this requirement
- Partial implementation may exist

**done**
- Requirement fully implemented
- Code complete and tested
- Ready for review

**blocked**
- Cannot proceed on this requirement
- Blocker documented in notes.md
- Waiting for resolution

### Requirements Progress

Progress calculated as:
```
Progress = (done_count / total_count) * 100%
```

Example:
```yaml
requirements:
  - id: R1
    status: done      # ✅
  - id: R2
    status: done      # ✅
  - id: R3
    status: in-progress  # ⏳
  - id: R4
    status: todo      # ⬜

Progress: 2/4 (50%)
```

## Interpreting Status

### Healthy Progress Indicators

**Good signs**:
- ✅ Requirements progressing steadily (not all stuck on todo)
- ✅ Regular commits visible in git log
- ✅ Notes.md being updated with progress
- ✅ Validation running and passing
- ✅ Task moving through states appropriately

**Warning signs**:
- ⚠️ All requirements still "todo" after 1+ days
- ⚠️ No commits for extended period
- ⚠️ Notes.md empty or outdated
- ⚠️ Status "in-progress" for >1 week
- ⚠️ Multiple requirements "blocked"

### When to Intervene

CTO should check in if:

1. **Task stuck in one state too long**
   - In-progress >3 days → Check with executor
   - Review >1 day → Check with reviewer
   - Changes-requested >2 days → Check with executor

2. **Requirements not progressing**
   - 0% progress after 1 day
   - <25% progress after 2 days
   - Stuck at 50-75% for extended time

3. **Multiple blockers**
   - 2+ requirements blocked
   - Blocker lasting >1 day
   - Same blocker appearing in multiple tasks

4. **Missing documentation**
   - Notes.md empty or not updated
   - No recent commits
   - No PR created when "review" status

## Status Queries

### Find Tasks by Status

**All in-progress tasks**:
```bash
python .claude/skills/task-manager/scripts/check_status.py all | grep "In Progress"
```

**All completed tasks**:
```bash
python .claude/skills/task-manager/scripts/check_status.py all | grep "Completed"
```

**All pending tasks**:
```bash
python .claude/skills/task-manager/scripts/check_status.py all | grep "Pending"
```

### Find Tasks by Progress

**Tasks with blockers**:
```bash
# Check YAML files for blocked requirements
grep -r "status: blocked" agent-work/tasks/*/TASK-*.yaml
```

**Tasks near completion** (>75% progress):
```bash
python .claude/skills/task-manager/scripts/check_status.py all | grep -E "\([7-9][0-9]%\|100%\)"
```

**Tasks with low progress** (<25%):
```bash
python .claude/skills/task-manager/scripts/check_status.py all | grep -E "\([0-2][0-9]%\)"
```

## Git Information

Status check also shows git-related info:

### Branch Information

```
Branch: task-009-redis-caching
Status: 3 commits ahead of main
```

Indicates:
- Task branch name
- How many commits ahead of main
- Whether branch exists locally

### Worktree Information

```
Worktree: ../task-009-redis-caching
Status: Active
```

Shows:
- Worktree path
- Whether worktree exists
- Whether it's an active working directory

### Pull Request Information

```
Pull Request: https://github.com/owner/repo/pull/123
Status: Open
Checks: Passing
```

If PR exists, shows:
- PR URL
- PR state (open/merged/closed)
- CI check status
- Review status

## Progress Tracking

### Daily Standup

Use status check for daily standup:

```bash
python .claude/skills/task-manager/scripts/check_status.py all
```

Shows:
- What's in progress
- What's completed
- What's blocked
- Overall project health

### Weekly Review

Check completed tasks:

```bash
# Tasks completed this week
git log --since="1 week ago" --grep="chore(tasks): mark" --oneline
```

Review progress velocity and estimate remaining work.

### Monthly Planning

Review all task status to:
- Identify patterns in blockers
- Estimate completion rates
- Plan next month's priorities
- Archive completed tasks

## Status Update Protocol

### Executor Updates

Executor should update status:

**When starting work**:
```yaml
status: in-progress
```

**When completing**:
```yaml
status: review
# Update all requirements to done
```

**When blocked**:
```yaml
status: blocked
# Update blocked requirements
# Document blocker in notes.md
```

### Reviewer Updates

Reviewer updates after review:

**When approving**:
```yaml
status: completed
```

**When requesting changes**:
```yaml
status: changes-requested
# Document issues in review.md
```

### CTO Updates

CTO updates after resolution:

**When unblocking**:
```yaml
status: in-progress
# Document resolution in notes.md
```

**After merge**:
```yaml
status: completed
```

## Status Monitoring Best Practices

### For CTO

**Daily**:
- Quick check of all tasks: `check_status.py all`
- Identify any blockers
- Verify progress on in-progress tasks

**Weekly**:
- Review completed tasks
- Assess velocity
- Plan upcoming week
- Archive completed work

**As Needed**:
- Deep dive on specific task: `check_status.py TASK-###`
- Check when executor/reviewer reports issue
- Verify before making strategic decisions

### For Executor

**Before starting work**:
- Check current status
- Verify requirements are clear
- Ensure not blocked

**During work**:
- Update requirement statuses as you progress
- Commit regularly so git status shows activity

**When stuck**:
- Mark requirement as blocked
- Document blocker
- Update task status to blocked
- Notify CTO

### For Reviewer

**When starting review**:
- Check task status (should be "review")
- Verify all requirements marked done
- Check PR exists

**After review**:
- Update status based on findings
- Document in review.md
- Notify executor if changes needed

## Status API

If you need programmatic access to status:

```python
# Import the status checker
from scripts.check_status import get_task_status

# Get status for specific task
status = get_task_status("TASK-009")

# Access status fields
print(status["task_id"])
print(status["status"])
print(status["progress_percentage"])
print(status["requirements"])
```

## Troubleshooting Status Checks

### Error: "Task not found"

**Problem**: TASK-### doesn't exist

**Solution**: Verify task ID is correct. Check `agent-work/tasks/` for available tasks.

### Error: "Invalid YAML"

**Problem**: TASK-###.yaml has syntax errors

**Solution**: Validate YAML syntax. Common issues:
- Missing quotes around strings with colons
- Incorrect indentation
- Missing required fields

### Warning: "Branch not found"

**Problem**: Task branch doesn't exist in git

**Solution**: Normal for unpublished tasks. If task should be published, run publish script.

### Warning: "Worktree not found"

**Problem**: Worktree directory missing

**Solution**: Normal for unpublished tasks or after worktree removal. Run publish script if needed.

## Summary

Status checking provides visibility into:
- Current state of all tasks
- Progress on requirements
- Git and PR information
- Areas needing attention

Regular status checks help CTO maintain project health and identify issues early.
