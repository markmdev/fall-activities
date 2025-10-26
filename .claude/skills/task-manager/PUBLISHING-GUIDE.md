# Task Publishing Guide

Guide for publishing tasks to git and creating isolated execution worktrees.

## When to Publish

Publish a task when:
- Task YAML is complete and reviewed
- Ready for executor to begin implementation
- All requirements and validation criteria are defined
- CTO has approved the task scope

## Publishing Process

### Quick Publish

```bash
bash .claude/skills/task-manager/scripts/publish_task.sh TASK-###
```

This single command handles everything. The sections below explain what happens.

### What Publishing Does

The publish script automatically performs these operations:

#### 1. Validation

Checks that:
- Task folder exists at `agent-work/tasks/TASK-###/`
- TASK-###.yaml file exists and is readable
- Currently on main branch
- Working directory is clean (no uncommitted changes)
- Task not already published (worktree doesn't exist)

If any check fails, script exits with error message.

#### 2. Commit to Main

```bash
git add agent-work/tasks/TASK-###/
git commit -m "chore(tasks): publish TASK-### - <title>"
```

Commits the task folder to main branch:
- Uses conventional commit format: `chore(tasks): ...`
- Includes task ID and title in commit message
- Only commits the specific task folder
- Preserves any existing staged changes

#### 3. Push to Origin

```bash
git push origin main
```

Pushes the commit to remote repository:
- Ensures task is backed up
- Makes task available to team
- Creates checkpoint before worktree creation

#### 4. Create Git Worktree

```bash
git worktree add ../task-###-slug -b task-###-slug main
```

Creates isolated working directory:
- Location: `../task-###-slug` (sibling to main repo)
- Branch: `task-###-slug` (new branch from main)
- Based on: Latest main (just pushed)
- Isolated: Independent of main working directory

**Why worktrees?**
- Clean slate for implementation
- No interference with main branch work
- Easy cleanup after merge
- Multiple tasks can be worked on in parallel

#### 5. Copy Environment Files

```bash
cp .env* ../task-###-slug/
```

Copies all environment files to worktree:
- `.env.local`
- `.env.development`
- `.env.production`
- Any other `.env*` files

**Why copy env files?**
- Worktree needs same configuration
- Executor can run app immediately
- Secrets don't need to be reconfigured

#### 6. Report Completion

Script outputs:
- Success message
- Worktree location
- Branch name
- Next steps for executor

## Script Output

Successful publish outputs structured information:

```json
{
  "task_id": "TASK-009",
  "title": "Implement Redis caching for API responses",
  "worktree_path": "../task-009-redis-caching",
  "branch": "task-009-redis-caching",
  "status": "published",
  "next_steps": "cd ../task-009-redis-caching && ./executor.sh TASK-009"
}
```

You can format this for the user or pass it to executor agent.

## After Publishing

### Option 1: Delegate to Executor Agent

From CTO session:
```
"Delegate TASK-009 to executor agent for implementation"
```

The Task tool will launch executor in the appropriate context.

### Option 2: Inform User to Launch Directly

Tell user:
```
Task TASK-009 published successfully.

Worktree created at: ../task-009-redis-caching
Branch: task-009-redis-caching

To start implementation:
cd ../task-009-redis-caching
./executor.sh TASK-009
```

### Option 3: Executor Launches Independently

Executor can start directly if they know task ID:
```bash
cd ../task-009-redis-caching
./executor.sh TASK-009
```

## Pre-Publishing Checklist

Before running publish script, verify:

### Task Brief Quality
- [ ] YAML is complete and valid
- [ ] All requirements defined with clear acceptance criteria
- [ ] Deliverables specified with file paths
- [ ] Implementation notes provide guidance
- [ ] Validation commands listed
- [ ] Resources linked

### Git State
- [ ] Currently on main branch
- [ ] Working directory clean (no uncommitted changes)
- [ ] Latest changes pulled from origin
- [ ] No merge conflicts

### Task Folder
- [ ] Task folder exists: `agent-work/tasks/TASK-###/`
- [ ] TASK-###.yaml exists and is readable
- [ ] Empty notes.md, review.md, patch.diff present
- [ ] Folder contains only expected files

## Troubleshooting

### Error: "Not on main branch"

**Problem**: Currently on a different branch

**Solution**:
```bash
git checkout main
```

Then retry publish.

### Error: "Working directory not clean"

**Problem**: Uncommitted changes exist

**Solution**:
```bash
git status  # Review changes
git add .
git commit -m "Prepare for task publish"
```

Then retry publish.

### Error: "Task folder not found"

**Problem**: Task TASK-### doesn't exist

**Solution**: Create task first using CREATION-GUIDE.md, then publish.

### Error: "Worktree already exists"

**Problem**: Task already published

**Solution**:
```bash
# If worktree exists but you need to republish:
git worktree remove ../task-###-slug
```

Then retry publish. **Warning**: This deletes any uncommitted work in worktree.

### Error: "Push failed"

**Problem**: Remote has changes you don't have locally

**Solution**:
```bash
git pull --rebase origin main
```

Resolve any conflicts, then retry publish.

## Worktree Management

### Listing Worktrees

See all active worktrees:
```bash
git worktree list
```

Output shows:
- Main repo path and branch
- Each worktree path and branch
- Commit hash for each

### Removing Worktrees

After task is merged and complete:
```bash
# Remove worktree
git worktree remove ../task-009-redis-caching

# Delete the branch (if merged)
git branch -d task-009-redis-caching

# Delete remote branch
git push origin --delete task-009-redis-caching
```

**Only remove worktrees after**:
- PR is merged
- No additional work needed
- All changes safely in main

### Worktree Best Practices

**DO**:
- Create one worktree per task
- Work exclusively in the worktree for that task
- Keep worktree lifespan short (1-3 days)
- Remove worktrees after merge

**DON'T**:
- Modify files in main repo while worktree is active
- Create multiple worktrees for same task
- Leave worktrees around after task completion
- Mix work from different tasks in one worktree

## Publishing Multiple Tasks

To publish multiple tasks in sequence:

```bash
# Publish each task individually
bash .claude/skills/task-manager/scripts/publish_task.sh TASK-009
bash .claude/skills/task-manager/scripts/publish_task.sh TASK-010
bash .claude/skills/task-manager/scripts/publish_task.sh TASK-011
```

Each gets its own worktree and branch:
- `../task-009-redis-caching` on branch `task-009-redis-caching`
- `../task-010-auth-timeout` on branch `task-010-auth-timeout`
- `../task-011-refactor-card` on branch `task-011-refactor-card`

All can be worked on in parallel by different executors.

## Integration with Task Workflow

Publishing is the handoff from CTO to Executor:

1. **CTO**: Creates task brief with requirements
2. **CTO**: Reviews and validates task brief
3. **CTO**: Publishes task (creates worktree)
4. **CTO**: Delegates to executor or informs user
5. **Executor**: Works in worktree on task branch
6. **Executor**: Creates PR when implementation complete
7. **Reviewer**: Reviews in worktree
8. **CTO**: Merges PR after approval
9. **CTO/Operator**: Removes worktree after merge

## After Task Completion

Once PR is merged:

1. Update task status in YAML:
   ```yaml
   status: completed
   ```

2. Commit status update to main:
   ```bash
   git add agent-work/tasks/TASK-###/TASK-###.yaml
   git commit -m "chore(tasks): mark TASK-### as completed"
   git push origin main
   ```

3. Remove worktree:
   ```bash
   git worktree remove ../task-###-slug
   git branch -d task-###-slug
   git push origin --delete task-###-slug
   ```

4. Update memory.jsonl if significant architectural decisions were made.

## Publishing Checklist Summary

Quick checklist before publishing:

- [ ] Task YAML complete
- [ ] On main branch
- [ ] Working directory clean
- [ ] Ready for executor
- [ ] Run publish script
- [ ] Verify worktree created
- [ ] Delegate or inform executor

Publishing transforms a task brief into an active, isolated workspace ready for implementation.
