# Claude Code Quick Reference

## Essential Commands

### Agent Sessions
```bash
./cto.sh                       # Start CTO main session (strategic)
./executor.sh TASK-###         # Start executor session (implementation)
./reviewer.sh TASK-###         # Start reviewer session (validation)
```

### Task Management (within sessions)
```bash
/task-create <description>     # Create new task with brief
/task-status [TASK-ID|all]     # Check task progress
/task-publish TASK-###         # Prepare task worktree
```

### Agent Delegation (from CTO session)
```bash
# CTO can delegate to subagents:
"Delegate TASK-009 to executor agent for implementation"
"Delegate TASK-009 to reviewer agent for validation"

# Subagents work independently and report back
```

### Testing & Validation
```bash
# Automatic skill invocation:
"Run the validation suite"
"Execute all tests with coverage"
"Check the code quality"
```

## Agent Roles & Responsibilities

| Agent | Primary Role | Key Actions | Restrictions |
|-------|-------------|-------------|--------------|
| **CTO** | Strategic planning | Create tasks, update memory, architectural decisions | No implementation |
| **Executor** | Implementation | Write code, run tests, create PRs | No memory updates |
| **Reviewer** | Quality assurance | Validate code, run checks, provide feedback | Read-only for code |

## File Structure

```
fall-activities/
├── .claude/
│   ├── agents/          # Agent configurations
│   │   ├── cto.md
│   │   ├── executor.md
│   │   └── reviewer.md
│   ├── skills/          # Reusable capabilities
│   │   ├── validation.md
│   │   ├── test-runner.md
│   │   └── memory-curator.md
│   └── commands/        # Slash commands
│       ├── task-create.md
│       ├── task-status.md
│       └── task-publish.md
└── agent-work/
    └── tasks/           # Task briefs and artifacts
        └── TASK-###/
            ├── TASK-###.yaml
            ├── notes.md
            ├── review.md
            └── patch.diff
```

## Common Workflows

### 1. CTO Session - Strategic Planning
```bash
# Start CTO session
./cto.sh

# Within session:
/task-create Add user profile page
/task-publish TASK-009

# Delegate to executor
"Delegate TASK-009 to executor agent for implementation"
```

### 2. Executor Session - Direct Implementation
```bash
cd ../task-009-user-profile
./executor.sh TASK-009

# Executor works on implementation
# Creates PR when complete
```

### 3. Reviewer Session - Validation
```bash
cd ../task-009-user-profile
./reviewer.sh TASK-009

# Or from CTO:
"Delegate TASK-009 to reviewer agent for validation"
```

### 4. Check Status (any session)
```bash
/task-status TASK-009    # Specific task
/task-status all         # All tasks
```

## Git Workflow

### Executor (Implementation)
```bash
git add .
git commit -m "TASK-009 implement user profile"
git push origin HEAD
gh pr create --base main --title "TASK-009 User Profile"
```

### Reviewer (Feedback)
```bash
git add agent-work/tasks/TASK-009/review.md
git commit -m "TASK-009 review notes"
git push origin HEAD
gh pr comment --body "Review complete, see review.md"
```

## Task YAML Structure
```yaml
id: TASK-009
title: Brief title
status: pending|in-progress|review|completed
summary: Why this exists
requirements:
  - id: R1
    description: What to do
    status: todo|done
validation:
  commands:
    - pnpm lint
    - pnpm test
```

## Memory Entry Format
```json
{
  "id": "mem-0009",
  "timestamp": "2024-10-25T12:00:00Z",
  "author": "cto",
  "summary": "Decision and rationale",
  "tags": ["architecture", "decision"],
  "links": ["TASK-009", "file.md"]
}
```

## Tool Permissions by Agent

| Tool | CTO | Executor | Reviewer |
|------|-----|----------|----------|
| Read | ✅ | ✅ | ✅ |
| Write | ✅ | ✅ | ❌ |
| Edit | ✅ | ✅ | ❌ |
| Bash | ✅ | ✅ | ✅ |
| TodoWrite | ✅ | ✅ | ✅ |
| Task | ✅ | ❌ | ❌ |
| Memory Update | ✅ | ❌ | ❌ |

## Debugging

### Check Configuration
```bash
ls -la .claude/agents/        # List agents
ls -la .claude/skills/         # List skills
ls -la .claude/commands/       # List commands
cat .claude/settings.local.json # View settings
```

### Test Agent
```bash
/test-agent                    # Run delegation test
```

### View Logs
```bash
claude-code --verbose "command" # Verbose output
```

## Tips & Tricks

1. **Parallel Execution**: Request multiple tasks in one command for concurrent processing
2. **Plan Mode**: Use `--plan` flag for dry runs
3. **Context Preservation**: Claude Code maintains context across the session
4. **Auto Skills**: Skills trigger automatically based on request context
5. **Progress Tracking**: TodoWrite updates show real-time progress

## Migration Checklist

- [x] `.claude/` directory created
- [x] Agents migrated to new format
- [x] Slash commands configured
- [x] Skills implemented
- [ ] Test complete workflow
- [ ] Deprecate old scripts
- [ ] Update team docs
- [ ] Training completed

## Need Help?

- Migration Guide: `docs/claude-code-migration.md`
- Original Docs: `docs/agent-*.md`
- Test Command: `/test-agent`
- Status Check: `/task-status all`