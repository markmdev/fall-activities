# Claude Code Configuration

This directory contains the Claude Code configuration for the fall-activities multi-agent development framework.

## Architecture

### Main Agent vs Subagents

The framework uses a **hybrid architecture**:

- **CTO Agent**: Main session (not a subagent)
  - Started via `./cto.sh`
  - Has full strategic context
  - Can delegate to subagents

- **Executor & Reviewer**: Subagents
  - Located in `.claude/agents/`
  - Can be invoked directly OR delegated to from CTO
  - Work independently with specific tool permissions

### Directory Structure

```
.claude/
├── README.md              # This file
├── settings.local.json    # Project-specific settings
├── agents/                # Subagent configurations
│   ├── executor.md        # Implementation subagent
│   └── reviewer.md        # Validation subagent
├── skills/                # Reusable capabilities
│   ├── validation.md      # Code quality checks
│   ├── test-runner.md     # Test execution
│   └── memory-curator.md  # Memory management
└── commands/              # Slash commands
    ├── task-create.md     # Create new task
    ├── task-status.md     # Check progress
    ├── task-publish.md    # Prepare worktree
    └── test-agent.md      # Test delegation
```

## Agent Invocation

### Starting Sessions

**CTO Session** (main agent):
```bash
./cto.sh
# Loads: prompts/cto-agent.md + full project context
```

**Executor Session** (direct):
```bash
cd ../task-009-feature
./executor.sh TASK-009
# Loads: prompts/executor-agent.md + task context
```

**Reviewer Session** (direct):
```bash
cd ../task-009-feature
./reviewer.sh TASK-009
# Loads: prompts/reviewer-agent.md + task context
```

### Delegation from CTO

Within CTO session, you can delegate to subagents:

```bash
# Delegate implementation
"Please delegate TASK-009 to the executor agent"

# Delegate validation
"Please delegate TASK-009 to the reviewer agent"
```

Claude Code's Task tool will automatically:
1. Load the subagent configuration from `.claude/agents/`
2. Apply tool restrictions
3. Execute in isolated context
4. Report results back to CTO

## Subagent Configurations

### Executor (`.claude/agents/executor.md`)

**Purpose**: Implementation and code changes

**Allowed Tools**:
- Read, Write, Edit - File operations
- Bash - Command execution
- TodoWrite - Progress tracking
- Glob, Grep - Code search
- NotebookEdit - Jupyter support
- WebFetch - Documentation lookup

**Restrictions**:
- Cannot update memory.jsonl
- Cannot modify review.md
- Cannot delegate to other agents

### Reviewer (`.claude/agents/reviewer.md`)

**Purpose**: Quality assurance and validation

**Allowed Tools**:
- Read, Glob, Grep - Read-only file access
- Bash - Validation commands
- TodoWrite - Progress tracking
- WebFetch - Documentation lookup
- AskUserQuestion - Clarifications

**Restrictions**:
- Read-only for code files
- Can only write to review.md
- Cannot modify implementation
- Cannot update memory.jsonl
- Cannot delegate to other agents

## Skills

Skills are automatically invoked by Claude Code based on context:

### validation
- Runs comprehensive validation suite
- Used by: Executor, Reviewer
- Triggers: "run validation", "check code quality"

### test-runner
- Executes and analyzes test suites
- Used by: Executor, Reviewer
- Triggers: "run tests", "check test coverage"

### memory-curator
- Manages memory.jsonl updates
- Used by: CTO only
- Triggers: "update memory", "record decision"

## Slash Commands

Custom commands available in any session:

### /task-create
Creates new task with comprehensive brief
```bash
/task-create Implement Redis caching
```

### /task-status
Displays task progress
```bash
/task-status TASK-009
/task-status all
```

### /task-publish
Prepares git worktree for task execution
```bash
/task-publish TASK-009
```

### /test-agent
Tests agent delegation system
```bash
/test-agent
```

## Settings

### settings.local.json

Project-specific permissions for external tools:

```json
{
  "permissions": {
    "allow": [
      "mcp__supabase__*",
      "Bash(curl:*)"
    ]
  }
}
```

Add tools here that should be auto-approved for this project.

## Usage Patterns

### Pattern 1: CTO-Driven Workflow
```
CTO Session (main)
  └─> Creates TASK-009
  └─> Delegates to Executor (subagent)
      └─> Implements changes
      └─> Creates PR
  └─> Delegates to Reviewer (subagent)
      └─> Validates work
      └─> Provides feedback
  └─> Reviews outcomes
  └─> Updates memory.jsonl
```

### Pattern 2: Direct Execution
```
Executor Session (direct)
  └─> cd task worktree
  └─> ./executor.sh TASK-009
  └─> Implements and completes

Reviewer Session (direct)
  └─> cd task worktree
  └─> ./reviewer.sh TASK-009
  └─> Reviews and provides verdict
```

### Pattern 3: Parallel Execution
```
CTO Session (main)
  ├─> Delegates TASK-009 to Executor (parallel)
  ├─> Delegates TASK-010 to Executor (parallel)
  └─> Monitors both concurrently
```

## Best Practices

1. **Use CTO for strategy**: Planning, prioritization, architectural decisions
2. **Use Executor for implementation**: Code changes, testing, PR creation
3. **Use Reviewer for validation**: QA, security checks, approval/rejection
4. **Maintain separation of concerns**: Each agent has specific responsibilities
5. **Document decisions**: CTO updates memory.jsonl for important insights
6. **Update task artifacts**: notes.md, review.md, patch.diff for traceability

## Troubleshooting

### Agent not found
```bash
# Check subagent exists
ls .claude/agents/

# Verify frontmatter
head -10 .claude/agents/executor.md
```

### Permission errors
```bash
# Check allowed-tools in agent config
grep "allowed-tools" .claude/agents/executor.md -A 10

# Update settings if needed
cat .claude/settings.local.json
```

### Delegation issues
```bash
# Ensure using correct syntax
"Delegate TASK-009 to executor agent"  # ✓ Correct
"Execute as executor"                   # ✗ May not work
```

## Migration Status

- [x] Directory structure created
- [x] Subagents configured (executor, reviewer)
- [x] Skills implemented (validation, test-runner, memory-curator)
- [x] Slash commands created (task-create, task-status, task-publish)
- [x] Wrapper scripts created (cto.sh, executor.sh, reviewer.sh)
- [ ] Complete workflow testing
- [ ] Deprecate old agentctl.sh
- [ ] Team training

## Documentation

- **Full Migration Guide**: `docs/claude-code-migration.md`
- **Quick Reference**: `docs/claude-code-quick-reference.md`
- **Agent Collaboration**: `docs/agent-collaboration.md`
- **Operations Guide**: `docs/agent-ops-guide.md`

## Support

For questions or issues:
1. Check documentation in `docs/`
2. Review agent prompts in `prompts/`
3. Test with `/test-agent` command
4. Consult Claude Code docs: https://docs.claude.com/

Remember: The goal is seamless coordination between strategic planning (CTO), implementation (Executor), and quality assurance (Reviewer).