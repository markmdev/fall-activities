# Agent Operations Guide (Claude Code)

This guide explains how to work with the Claude Code multi-agent development framework as a human operator.

## Repository Structure

### Core Files
- **CLAUDE.md** - Repository guidelines for Claude Code workflow
- **project.yaml** - Infrastructure metadata (apps, packages, commands, services)
- **workspace.map.json** - Quick reference for key directories and configs
- **memory.jsonl** - CTO-curated decision log (append-only)
- **conventions.md** - Development standards and workflow rules

### Agent Configuration
- **.claude/** - Claude Code configuration directory
  - **agents/** - Subagent configs (executor.md, reviewer.md)
  - **skills/** - Reusable capabilities with helper scripts
    - **task-manager/** - Task lifecycle management (create, publish, status)
    - **validation/** - Code quality validation
    - **memory-curator/** - Memory.jsonl management
  - **settings.local.json** - Project-specific permissions

### Agent Prompts
- **prompts/** - Main session agent prompts (Claude Code)
  - **cto-agent.md** - Strategic planning agent
  - **executor-agent.md** - Implementation agent
  - **reviewer-agent.md** - QA validation agent
- **codex-prompts/** - Original Codex prompts (archived)

### Task Workspace
- **agent-work/tasks/TASK-###/** - Per-task folders containing:
  - **TASK-###.yaml** - Task brief with requirements
  - **notes.md** - Executor implementation log
  - **review.md** - Reviewer findings

### Documentation
- **docs/** - Project documentation
  - **architecture-plan.md** - Long-term technical strategy
  - **task-backlog.md** - Prioritized work items
  - **refactor-roadmap.md** - Near-term refactoring
  - **data-model.md** - Database schema
  - **environment.md** - Environment variables
  - **agent-collaboration.md** - Multi-agent coordination
  - **agent-ops-guide.md** - This file

## Quick Start

### Launch Agents

**CTO Session** (strategic planning):
```bash
./cto.sh
```
Loads CTO prompt with project context, backlog, memory, and conventions.

**Executor Session** (implementation):
```bash
cd ../task-009-feature
./executor.sh TASK-009
```
Loads executor prompt with task brief, notes, and project context.

**Reviewer Session** (validation):
```bash
cd ../task-009-feature
./reviewer.sh TASK-009
```
Loads reviewer prompt with task brief, executor notes, patch diff, and checklist.

### Task Management Scripts

All operations can be triggered from within CTO Claude Code session using the task-manager Skill:

**Create Task**:
```bash
python .claude/skills/task-manager/scripts/create_task.py
# Returns task ID and folder path
# CTO then fills TASK-###.yaml from template
```

**Check Status**:
```bash
python .claude/skills/task-manager/scripts/check_status.py TASK-009    # Specific task
python .claude/skills/task-manager/scripts/check_status.py all         # All tasks
```

**Publish Task**:
```bash
bash .claude/skills/task-manager/scripts/publish_task.sh TASK-009
```

## Creating Tasks

### Option 1: Using task-manager Skill (Recommended)

From CTO session, when user requests task creation, CTO will:
1. Run: `python .claude/skills/task-manager/scripts/create_task.py`
2. Script determines next task ID and creates folder structure
3. CTO fills `TASK-###.yaml` from template with:
   - Title and summary
   - Requirements and deliverables
   - Validation commands
   - Implementation notes

### Option 2: Manual Creation

For more control:

1. Copy the template:
```bash
cp -r agent-work/tasks/TASK-000-template agent-work/tasks/TASK-009
```

2. Edit `TASK-009.yaml`:
   - Update id, title, summary
   - Define requirements with acceptance criteria
   - List deliverables with paths
   - Specify validation commands
   - Add implementation notes and resources

3. Initialize empty files:
   - `notes.md` - For executor logging
   - `review.md` - For reviewer findings

## Publishing Tasks

### Using task-manager Skill (Recommended)

From CTO session:
```bash
bash .claude/skills/task-manager/scripts/publish_task.sh TASK-009
```

### Using taskctl.sh Script

From repository root:
```bash
./taskctl.sh publish TASK-009 [slug]
```

This automatically:
1. Validates task folder and YAML
2. Commits task to main branch
3. Pushes to origin/main
4. Creates git worktree at `../task-009-slug`
5. Creates branch `task-009-slug`
6. Copies `.env*` files to worktree

## Agent Workflow Patterns

### Pattern 1: CTO-Orchestrated Workflow

```bash
# 1. Start CTO session
./cto.sh

# 2. Create task
python .claude/skills/task-manager/scripts/create_task.py
# Fill TASK-009.yaml

# 3. Publish task
bash .claude/skills/task-manager/scripts/publish_task.sh TASK-009

# 4. Delegate to executor
"Delegate TASK-009 to executor agent for implementation"

# 5. Monitor progress
python .claude/skills/task-manager/scripts/check_status.py TASK-009

# 6. After executor completes, delegate to reviewer
"Delegate TASK-009 to reviewer agent for validation"

# 7. Review outcomes and update memory
"Review TASK-009 outcomes and update memory.jsonl with insights"

# 8. Human operator merges PR
```

### Pattern 2: Direct Agent Launch

```bash
# 1. CTO creates and publishes task
./cto.sh
python .claude/skills/task-manager/scripts/create_task.py
# Fill TASK-009.yaml
bash .claude/skills/task-manager/scripts/publish_task.sh TASK-009

# 2. Executor works in worktree
cd ../task-009-feature-name
./executor.sh TASK-009
# Executor implements, validates, creates PR

# 3. Reviewer validates work
cd ../task-009-feature-name
./reviewer.sh TASK-009
# Reviewer runs checks, documents findings

# 4. CTO reviews and approves
./cto.sh
python .claude/skills/task-manager/scripts/check_status.py TASK-009
"Review TASK-009 and update memory if needed"

# 5. Human operator merges
```

### Pattern 3: Parallel Execution

```bash
# From CTO session:
./cto.sh

# Create multiple tasks
python .claude/skills/task-manager/scripts/create_task.py
# Fill TASK-009.yaml
python .claude/skills/task-manager/scripts/create_task.py
# Fill TASK-010.yaml

# Publish both
bash .claude/skills/task-manager/scripts/publish_task.sh TASK-009
bash .claude/skills/task-manager/scripts/publish_task.sh TASK-010

# Delegate both in parallel
"Delegate TASK-009 and TASK-010 to executor agent in parallel"

# Monitor both
python .claude/skills/task-manager/scripts/check_status.py all
```

## Executor Workflow

The executor agent will:

1. **Read Context**
   - Task brief (TASK-###.yaml)
   - Existing notes.md
   - Project conventions

2. **Implement Changes**
   - Modify only task-relevant files
   - Follow coding standards
   - Write tests for new code

3. **Track Progress**
   - Use TodoWrite to show implementation steps
   - Update notes.md with decisions
   - Document obstacles and solutions

4. **Validate Work**
   - Run validation suite (lint, test, build)
   - Use `validation` skill for comprehensive checks
   - Fix any failures

5. **Create Artifacts**
   - Update YAML requirement statuses
   - Add Outcome section to notes.md

6. **Open Pull Request**
   ```bash
   git push origin HEAD
   gh pr create --base main --head <branch> --title "TASK-###..." --body-file agent-work/tasks/TASK-###/notes.md
   ```

## Reviewer Workflow

The reviewer agent will:

1. **Read Context**
   - Task brief
   - Executor's notes.md
   - Git changes via `git diff origin/main...HEAD`

2. **Inspect Code**
   - Review changes for quality
   - Check security implications
   - Verify performance impact

3. **Run Validation**
   - Execute all validation commands
   - Use `validation` skill for comprehensive checks
   - Use `test-runner` skill for test analysis

4. **Verify Requirements**
   - Check each requirement in YAML
   - Test functionality manually if needed
   - Verify edge cases handled

5. **Document Findings**
   - Create comprehensive review.md
   - Provide specific, actionable feedback
   - Mark as APPROVED, CHANGES REQUESTED, or BLOCKED

6. **Comment on PR**
   ```bash
   gh pr comment [PR-URL] --body-file review-summary.md
   ```

7. **Commit Review Artifacts**
   ```bash
   git add agent-work/tasks/TASK-###/review.md
   git commit -m "TASK-### review notes"
   git push origin HEAD
   ```

## CTO Workflow

The CTO agent will:

1. **Strategic Planning**
   - Review project backlog
   - Identify priorities
   - Create task briefs

2. **Task Management**
   - Use task-manager Skill for new tasks
   - Define clear requirements
   - Set validation criteria

3. **Coordination**
   - Delegate to executor for implementation
   - Delegate to reviewer for validation
   - Monitor progress via check_status.py script

4. **Conflict Resolution**
   - Review both executor and reviewer perspectives
   - Make authoritative decisions
   - Communicate rationale

5. **Memory Curation**
   - Update memory.jsonl with insights
   - Use memory-curator Skill for assistance
   - Capture architectural decisions

6. **Documentation**
   - Update architecture docs
   - Maintain roadmap and backlog
   - Keep conventions current

## Task Lifecycle (Human Perspective)

### 1. Planning Phase
- CTO agent creates task brief
- Task published and worktree created
- Requirements clearly defined

### 2. Implementation Phase
- Executor agent implements changes
- Progress visible via TodoWrite
- Notes.md documents decisions
- PR created when complete

### 3. Review Phase
- Reviewer agent validates work
- Runs comprehensive checks
- Documents findings
- Approves or requests changes

### 4. Resolution Phase (if changes needed)
- Executor addresses feedback
- Re-validation by reviewer
- Iterates until approved

### 5. Merge Phase
- CTO provides final approval
- **Human operator merges PR**
- Task marked completed
- Insights added to memory

## Monitoring Progress

### Check Individual Task
```bash
python .claude/skills/task-manager/scripts/check_status.py TASK-009
```

Shows:
- Current status
- Requirements progress
- Validation results
- PR status
- Review status

### Check All Tasks
```bash
python .claude/skills/task-manager/scripts/check_status.py all
```

Shows summary table:
- Task IDs and titles
- Status for each task
- Requirements completion percentage
- PR links
- Last updated timestamps

### View TodoWrite Progress

When agents are working, TodoWrite shows real-time progress of subtasks being completed.

## Troubleshooting

### Agent Not Found
```bash
# Check agent exists
ls .claude/agents/

# Verify agent frontmatter
head -10 .claude/agents/executor.md
```

### Delegation Fails
```bash
# Ensure using correct syntax
"Delegate TASK-009 to executor agent"  # ✓ Correct

# Check agent is properly configured
cat .claude/agents/executor.md | grep "name:"
```

### Task Creation Issues
```bash
# Verify template exists
ls agent-work/tasks/TASK-000-template/

# Check permissions
ls -la agent-work/tasks/
```

### Worktree Problems
```bash
# List existing worktrees
git worktree list

# Remove stale worktree
git worktree remove ../task-009-feature

# Prune references
git worktree prune
```

### PR Issues
```bash
# Check branch is pushed
git branch -r | grep task-009

# Verify gh CLI is authenticated
gh auth status

# Check PR template
cat .github/pull_request_template.md  # if exists
```

## Best Practices

### For Human Operators

1. **Start with CTO Session**
   - Use CTO for planning and coordination
   - Create clear, focused tasks
   - Review outcomes before merging

2. **Use task-manager Skill**
   - Faster than manual operations
   - Consistent task creation
   - Built-in validation via helper scripts

3. **Monitor Progress**
   - Check status regularly via check_status.py
   - Review agent TodoWrite updates
   - Read notes.md and review.md

4. **Trust the Process**
   - Let agents complete their workflows
   - Review final outputs thoroughly
   - Provide feedback for improvement

5. **Maintain Documentation**
   - Keep memory.jsonl current
   - Update architecture docs
   - Refine conventions as needed

### For Task Management

1. **Keep Tasks Focused**
   - Single responsibility per task
   - Clear acceptance criteria
   - Realistic scope

2. **Define Clear Validation**
   - Specific commands to run
   - Manual testing steps
   - Success criteria

3. **Provide Context**
   - Link to relevant docs
   - Reference related code
   - Explain architectural constraints

4. **Track Decisions**
   - Document in notes.md during execution
   - Update memory.jsonl for significant insights
   - Keep audit trail complete

## Migration from Codex

### Original Scripts (Deprecated)
- `agentctl.sh` - Old agent launcher (still works, use new scripts instead)
- Original docs in `codex-agent-docs/`
- Original prompts in `codex-prompts/`

### New Scripts (Current)
- `./cto.sh` - Launch CTO session
- `./executor.sh TASK-###` - Launch executor
- `./reviewer.sh TASK-###` - Launch reviewer
- Slash commands for task management

### Key Differences
- **Native delegation** via Task tool
- **Real-time progress** via TodoWrite
- **Auto-invoked skills** for validation/testing
- **Better context** management
- **Tool permissions** enforced

See `docs/claude-code-migration.md` for detailed migration guide.

## Getting Help

- **Quick Reference**: `docs/claude-code-quick-reference.md`
- **Migration Guide**: `docs/claude-code-migration.md`
- **Agent Collaboration**: `docs/agent-collaboration.md`
- **Test System**: `/test-agent` command
- **Claude Code Docs**: https://docs.claude.com/en/docs/claude-code/

## Common Operations

### Start New Feature Work
```bash
./cto.sh
python .claude/skills/task-manager/scripts/create_task.py
# Fill TASK-009.yaml
bash .claude/skills/task-manager/scripts/publish_task.sh TASK-009
"Delegate TASK-009 to executor agent"
```

### Review Completed Work
```bash
./cto.sh
python .claude/skills/task-manager/scripts/check_status.py TASK-009
"Delegate TASK-009 to reviewer agent"
```

### Check Project Status
```bash
./cto.sh
python .claude/skills/task-manager/scripts/check_status.py all
"Review current backlog and identify next priorities"
```

### Update Architecture
```bash
./cto.sh
"Update memory.jsonl with recent architectural decisions"
"Review and update docs/architecture-plan.md"
```

---

**Remember**: The multi-agent system is designed to maintain high quality through specialized roles and thorough validation. Trust the process, but always review final outputs before merging.
