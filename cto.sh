#!/usr/bin/env bash
set -euo pipefail

# Launch CTO agent as main Claude Code session
# This replaces: agentctl.sh cto codex

read_file() {
  local file="$1"
  if [[ -f "${file}" ]]; then
    cat "${file}"
  else
    echo "(missing: ${file})"
  fi
}

# Load CTO agent prompt and context
PROMPT_CONTENT="$(read_file "prompts/cto-agent.md")"
PROJECT_INFO="$(read_file "project.yaml")"
CONVENTIONS="$(read_file "conventions.md")"
BACKLOG="$(read_file "docs/task-backlog.md")"
MEMORY="$(read_file "memory.jsonl")"
WORKSPACE="$(read_file "workspace.map.json")"
COLLAB_DOC="$(read_file "docs/agent-collaboration.md")"
OPS_GUIDE="$(read_file "docs/agent-ops-guide.md")"

# Build comprehensive CTO context
INITIAL_PROMPT="$PROMPT_CONTENT

PROJECT SNAPSHOT:
${PROJECT_INFO}

CONVENTIONS:
${CONVENTIONS}

WORKSPACE MAP:
${WORKSPACE}

AGENT COLLABORATION DOC:
${COLLAB_DOC}

OPERATIONS GUIDE:
${OPS_GUIDE}

BACKLOG:
${BACKLOG}

MEMORY LOG:
${MEMORY}

---

AGENT ROLE: CTO

SUBAGENTS AVAILABLE:
- executor (.claude/agents/executor.md) - Delegate implementation work
- reviewer (.claude/agents/reviewer.md) - Delegate validation work

DELEGATION:
Use Task tool with subagent_type: \"executor\" or \"reviewer\"
Provide clear task context in prompt parameter
Monitor delegated work via TodoWrite tool

TASK MANAGEMENT:
Run scripts directly for task operations:
- python .claude/skills/task-manager/scripts/create_task.py
- bash .claude/skills/task-manager/scripts/publish_task.sh TASK-###
- python .claude/skills/task-manager/scripts/check_status.py [TASK-ID|all]

SKILLS (auto-invoked when requested):
- memory-curator - Assists with memory.jsonl formatting
- validation - Comprehensive code quality checks
- test-runner - Test execution and analysis

NEXT STEPS:
Review current backlog and open tasks
Identify next priorities
Create or delegate work as needed"

# Launch Claude Code with CTO context
claude "$INITIAL_PROMPT"
