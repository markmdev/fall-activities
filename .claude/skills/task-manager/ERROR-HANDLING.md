# Task Manager Error Handling

Common errors and solutions for task management operations.

## Task Creation Errors

### Error: "Task directory already exists"

**Problem**: Attempting to create a task that already exists

**Output**:
```
Error: Task TASK-009 already exists at agent-work/tasks/TASK-009
```

**Solution**:
- Check existing tasks: `ls agent-work/tasks/`
- Use next available number
- Or modify existing task instead of creating new

### Error: "Cannot determine next task ID"

**Problem**: Task folder structure is corrupted or missing

**Output**:
```
Error: Cannot read task folders to determine next ID
```

**Solution**:
```bash
# Check if agent-work/tasks/ exists
ls -la agent-work/

# If missing, create it
mkdir -p agent-work/tasks

# Verify template exists
ls -la agent-work/tasks/TASK-000-template/
```

### Error: "Python not found"

**Problem**: Python is not available in the environment

**Output**:
```
bash: python: command not found
```

**Solution**:
```bash
# Try python3 instead
python3 .claude/skills/task-manager/scripts/create_task.py

# Or check Python installation
which python
which python3
```

### Error: "Permission denied"

**Problem**: Script doesn't have execute permissions

**Output**:
```
Permission denied: create_task.py
```

**Solution**:
```bash
# Add execute permission
chmod +x .claude/skills/task-manager/scripts/create_task.py

# Or run with python explicitly
python .claude/skills/task-manager/scripts/create_task.py
```

## Task Publishing Errors

### Error: "Not on main branch"

**Problem**: Attempting to publish from a different branch

**Output**:
```
Error: Must be on main branch to publish tasks
Current branch: task-009-feature
```

**Solution**:
```bash
# Save current work
git add .
git commit -m "WIP: save current work"

# Switch to main
git checkout main

# Publish task
bash .claude/skills/task-manager/scripts/publish_task.sh TASK-009

# Return to previous branch if needed
git checkout task-009-feature
```

### Error: "Working directory not clean"

**Problem**: Uncommitted changes exist in repository

**Output**:
```
Error: Working directory has uncommitted changes
Please commit or stash changes before publishing
```

**Solution**:
```bash
# Check what's uncommitted
git status

# Option 1: Commit changes
git add .
git commit -m "Prepare for task publish"

# Option 2: Stash changes temporarily
git stash
# ... publish task ...
git stash pop  # Restore changes later

# Then retry publish
bash .claude/skills/task-manager/scripts/publish_task.sh TASK-009
```

### Error: "Task folder not found"

**Problem**: Task TASK-### doesn't exist

**Output**:
```
Error: Task folder not found: agent-work/tasks/TASK-009
```

**Solution**:
1. Verify task was created:
   ```bash
   ls agent-work/tasks/ | grep TASK-009
   ```

2. If missing, create it first:
   ```bash
   python .claude/skills/task-manager/scripts/create_task.py
   ```

3. Then publish

### Error: "Task YAML not found or empty"

**Problem**: TASK-###.yaml missing or has no content

**Output**:
```
Error: TASK-009.yaml not found or is empty
```

**Solution**:
1. Check if file exists:
   ```bash
   ls -la agent-work/tasks/TASK-009/TASK-009.yaml
   ```

2. If empty, fill it using template:
   - Read [CREATION-GUIDE.md](CREATION-GUIDE.md)
   - Use template at [templates/task.yaml.template](templates/task.yaml.template)
   - Fill in requirements and validation

3. Then retry publish

### Error: "Worktree already exists"

**Problem**: Worktree for this task already created

**Output**:
```
Error: Worktree already exists at ../task-009-redis-caching
fatal: '../task-009-redis-caching' already exists
```

**Solution**:

**Option 1** - If worktree has uncommitted work you want to keep:
```bash
# Navigate to worktree
cd ../task-009-redis-caching

# Commit the work
git add .
git commit -m "TASK-009 progress checkpoint"
git push origin HEAD

# Continue working in existing worktree
```

**Option 2** - If worktree can be deleted (work already committed/merged):
```bash
# Remove existing worktree
git worktree remove ../task-009-redis-caching

# Remove the branch if needed
git branch -D task-009-redis-caching

# Retry publish
bash .claude/skills/task-manager/scripts/publish_task.sh TASK-009
```

### Error: "Push failed - rejected"

**Problem**: Remote has changes you don't have locally

**Output**:
```
Error: failed to push some refs to 'origin'
hint: Updates were rejected because the remote contains work
```

**Solution**:
```bash
# Pull latest changes with rebase
git pull --rebase origin main

# Resolve any conflicts if they appear
# Then retry publish
bash .claude/skills/task-manager/scripts/publish_task.sh TASK-009
```

### Error: "Permission denied (publickey)"

**Problem**: Git authentication issue

**Output**:
```
Permission denied (publickey).
fatal: Could not read from remote repository.
```

**Solution**:
```bash
# Check SSH keys
ssh -T git@github.com

# If authentication fails, configure git credentials
# or use HTTPS instead of SSH
```

## Status Check Errors

### Error: "Task not found"

**Problem**: Task ID doesn't exist

**Output**:
```
Error: Task TASK-099 not found
```

**Solution**:
```bash
# List all tasks
ls agent-work/tasks/

# Or check all task statuses
python .claude/skills/task-manager/scripts/check_status.py all

# Use correct task ID
```

### Error: "Invalid YAML in task file"

**Problem**: TASK-###.yaml has syntax errors

**Output**:
```
Error: Failed to parse TASK-009.yaml
YAML syntax error at line 15
```

**Solution**:
1. Read the YAML file:
   ```bash
   cat agent-work/tasks/TASK-009/TASK-009.yaml
   ```

2. Common YAML errors:
   - Missing quotes around strings with colons
   - Incorrect indentation (use spaces, not tabs)
   - Unclosed brackets or braces
   - Missing required fields

3. Fix syntax errors

4. Validate YAML:
   ```bash
   # Using Python
   python -c "import yaml; yaml.safe_load(open('agent-work/tasks/TASK-009/TASK-009.yaml'))"
   ```

5. Retry status check

### Error: "Cannot determine git status"

**Problem**: Not in a git repository or git not available

**Output**:
```
Error: Not a git repository
```

**Solution**:
```bash
# Verify you're in the correct directory
pwd

# Should be in project root
cd /path/to/fall-activities

# Check git is available
git --version

# Retry status check
```

## Script Errors

### Error: "Module not found"

**Problem**: Python can't find required modules

**Output**:
```
ModuleNotFoundError: No module named 'pathlib'
```

**Solution**:
```bash
# Check Python version (should be 3.6+)
python --version

# Install dependencies if needed
pip install -r requirements.txt

# Or use python3 explicitly
python3 .claude/skills/task-manager/scripts/create_task.py
```

### Error: "Bash script not found"

**Problem**: Script path is incorrect

**Output**:
```
bash: .claude/skills/task-manager/scripts/publish_task.sh: No such file or directory
```

**Solution**:
```bash
# Verify you're in project root
pwd

# Check script exists
ls -la .claude/skills/task-manager/scripts/

# Use absolute path if needed
bash /Users/mark/fall-activities/. claude/skills/task-manager/scripts/publish_task.sh TASK-009
```

### Error: "Script exited with error code"

**Problem**: Script encountered internal error

**Output**:
```
Script exited with code 1
```

**Solution**:
1. Run script with verbose output:
   ```bash
   bash -x .claude/skills/task-manager/scripts/publish_task.sh TASK-009
   ```

2. Check error messages in output

3. Common causes:
   - Missing dependencies
   - Permission issues
   - Git state problems
   - File system issues

4. Fix underlying issue and retry

## Git Worktree Errors

### Error: "Cannot remove worktree"

**Problem**: Worktree is locked or has uncommitted changes

**Output**:
```
Error: Cannot remove worktree (locked or modified)
```

**Solution**:
```bash
# Check worktree status
git worktree list

# Navigate to worktree
cd ../task-009-redis-caching

# Check for uncommitted changes
git status

# Option 1: Commit changes
git add .
git commit -m "Save progress"
git push origin HEAD

# Option 2: Discard changes
git reset --hard HEAD

# Return to main repo
cd /path/to/fall-activities

# Force remove if needed
git worktree remove --force ../task-009-redis-caching
```

### Error: "Worktree is corrupted"

**Problem**: Worktree in inconsistent state

**Output**:
```
Error: Worktree entry is corrupted
```

**Solution**:
```bash
# List worktrees
git worktree list

# Prune invalid entries
git worktree prune

# Remove worktree directory manually if needed
rm -rf ../task-009-redis-caching

# Clean up git references
git worktree prune

# Create new worktree if needed
bash .claude/skills/task-manager/scripts/publish_task.sh TASK-009
```

## Environment File Errors

### Error: "No .env files to copy"

**Problem**: No environment files exist in main repo

**Output**:
```
Warning: No .env* files found to copy to worktree
```

**Solution**:
This is usually not a critical error. Either:

**Option 1** - Create environment files:
```bash
# Copy from example
cp .env.example .env.local

# Fill in values
```

**Option 2** - Continue without them:
Worktree will work without .env files if app doesn't require them.

### Error: "Cannot copy .env files"

**Problem**: Permission issues copying environment files

**Output**:
```
Error: Permission denied copying .env files
```

**Solution**:
```bash
# Check .env file permissions
ls -la .env*

# Fix permissions
chmod 644 .env.local

# Retry publish
```

## Recovery Procedures

### Recover from Failed Publish

If publish fails partway through:

```bash
# 1. Check what was completed
git log -1  # Was task committed?
git worktree list  # Was worktree created?

# 2. Clean up partial state
# If commit exists but worktree doesn't:
bash .claude/skills/task-manager/scripts/publish_task.sh TASK-009

# If worktree exists but commit doesn't:
git worktree remove ../task-009-redis-caching
# Fix commit issue, then retry
```

### Recover Corrupted Task

If task YAML gets corrupted:

```bash
# 1. Backup current state
cp agent-work/tasks/TASK-009/TASK-009.yaml agent-work/tasks/TASK-009/TASK-009.yaml.backup

# 2. Try to recover from git history
git log --all --full-history -- "agent-work/tasks/TASK-009/TASK-009.yaml"
git show <commit-hash>:agent-work/tasks/TASK-009/TASK-009.yaml > agent-work/tasks/TASK-009/TASK-009.yaml

# 3. Or restore from template
cp agent-work/tasks/TASK-000-template/TASK-000.yaml agent-work/tasks/TASK-009/TASK-009.yaml
# Fill in manually
```

### Clean Up Stale Worktrees

Remove all completed task worktrees:

```bash
# List all worktrees
git worktree list

# For each completed task:
# 1. Verify PR is merged
gh pr view <pr-number>

# 2. Remove worktree
git worktree remove ../task-009-redis-caching

# 3. Delete local branch
git branch -d task-009-redis-caching

# 4. Delete remote branch (if safe)
git push origin --delete task-009-redis-caching
```

## Prevention Best Practices

### Before Creating Tasks
- [ ] Verify agent-work/tasks/ directory exists
- [ ] Confirm template exists
- [ ] Check Python is available

### Before Publishing Tasks
- [ ] Verify on main branch
- [ ] Ensure working directory is clean
- [ ] Pull latest changes from origin
- [ ] Confirm task YAML is complete and valid
- [ ] Check no worktree already exists

### Before Checking Status
- [ ] Verify task ID is correct
- [ ] Ensure in project root directory
- [ ] Confirm git repository is healthy

## Getting Help

If errors persist:

1. **Check script logs**: Run with verbose output (`bash -x`)
2. **Verify environment**: Check Python, git, filesystem permissions
3. **Review recent changes**: `git log` for task-related commits
4. **Clean state**: Remove and recreate if corrupted
5. **Consult CTO**: For complex issues or data loss concerns

## Error Reporting

When reporting errors, include:

```
Error occurred during: [creation/publishing/status-check]
Command executed: [exact command]
Error message: [full error output]
Environment: [Python version, git version, OS]
Current directory: [pwd output]
Git status: [git status output]
```

This helps diagnose and resolve issues quickly.
