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

You are now operating as the CTO agent. You have access to:
- Executor subagent (.claude/agents/executor.md) - delegate implementation via Task tool
- Reviewer subagent (.claude/agents/reviewer.md) - delegate validation via Task tool

To delegate work:
- Use Task tool with subagent_type: \"executor\" or \"reviewer\"
- Provide clear task context in the prompt
- Monitor progress via TodoWrite tool

Available slash commands:
- /task-create <description> - Create new task
- /task-status [TASK-ID|all] - Check progress
- /task-publish TASK-### - Prepare worktree

Available skills (auto-invoked):
- validation - Code quality checks
- memory-curator - Update memory.jsonl (CTO-only)
- test-runner - Test execution

Begin by reviewing current state and identifying next priorities."

# Launch Claude Code with CTO context
claude-code "$INITIAL_PROMPT"
