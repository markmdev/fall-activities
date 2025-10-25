---
description: Publish task to git and prepare worktree for execution
---

Publish and prepare task: $1 with optional slug: $2

## Instructions

Execute the task publication workflow

### 1. Validate Task
- Verify task folder exists at `agent-work/tasks/$1/`
- Check that `$1.yaml` exists and is valid
- Extract task title from YAML
- Generate slug from title if $2 not provided

### 2. Commit Task to Main
```bash
# Stage task folder
git add agent-work/tasks/$1/

# Commit with task message
git commit -m "$1 publish task: [title]"

# Push to main
git push origin main
```

### 3. Create Git Worktree
```bash
# Create branch name
BRANCH="task-${TASK_ID}-${SLUG}"

# Create worktree
git worktree add ../$BRANCH -b $BRANCH

# Copy environment files
cp .env* ../$BRANCH/ 2>/dev/null || true

# Confirm worktree created
cd ../$BRANCH && pwd
```

### 4. Initialize Task Workspace
In the new worktree:
- Verify branch is set up correctly
- Ensure clean git status
- Confirm task files are accessible
- Set up any required dependencies

### 5. Display Next Steps

Output:
```
✅ Task $1 published successfully

Task: [Title]
Branch: task-###-[slug]
Worktree: ../task-###-[slug]

Next steps:
1. Navigate to worktree: cd ../task-###-[slug]
2. Execute task: Use Task tool to delegate to executor agent
   - Or directly: claude-code "Execute TASK-### as executor agent"
3. Monitor progress: /task-status $1

The executor agent will:
- Implement requirements
- Update notes.md
- Run validation
- Create PR when complete
```

## Error Handling

Check for and handle:
- Task already published (worktree exists)
- Invalid task ID format
- Missing task files
- Git conflicts
- Permission issues

## Cleanup Option

If worktree already exists, offer to:
1. Remove existing worktree
2. Delete remote branch
3. Start fresh

```bash
# Cleanup commands if needed
git worktree remove ../task-###-[slug]
git branch -D task-###-[slug]
git push origin --delete task-###-[slug]
```