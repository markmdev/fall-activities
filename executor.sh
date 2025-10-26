#!/usr/bin/env bash
set -euo pipefail

# Launch Executor agent directly for a specific task
# This is used when working directly in a task worktree
# Usage: ./executor.sh TASK-###

usage() {
  cat <<'EOF'
Usage:
  executor.sh TASK-ID

Example:
  executor.sh TASK-009

This launches Claude Code with executor agent context for the specified task.
You should run this from within the task worktree.
EOF
}

TASK_INPUT="${1:-}"
if [[ -z "${TASK_INPUT}" ]]; then
  echo "Missing TASK_ID" >&2
  usage
  exit 1
fi

TASK_ID="$(echo "${TASK_INPUT}" | tr '[:lower:]' '[:upper:]')"
TASK_DIR="agent-work/tasks/${TASK_ID}"

if [[ ! -d "${TASK_DIR}" ]]; then
  echo "Task directory not found: ${TASK_DIR}" >&2
  exit 1
fi

read_file() {
  local file="$1"
  if [[ -f "${file}" ]]; then
    cat "${file}"
  else
    echo "(missing: ${file})"
  fi
}

# Load executor context
PROMPT_CONTENT="$(read_file "prompts/executor-agent.md")"
TASK_BRIEF="$(read_file "${TASK_DIR}/${TASK_ID}.yaml")"
TASK_NOTES="$(read_file "${TASK_DIR}/notes.md")"
CONVENTIONS="$(read_file "conventions.md")"
PROJECT_INFO="$(read_file "project.yaml")"
MEMORY="$(read_file "memory.jsonl")"

# Build executor context
INITIAL_PROMPT="$PROMPT_CONTENT

TASK BRIEF (${TASK_ID}):
${TASK_BRIEF}

CURRENT NOTES:
${TASK_NOTES}

REFERENCE — CONVENTIONS:
${CONVENTIONS}

REFERENCE — PROJECT SNAPSHOT:
${PROJECT_INFO}

MEMORY LOG:
${MEMORY}

---

AGENT ROLE: Executor for ${TASK_ID}

IMPLEMENTATION WORKFLOW:
1. Read task brief requirements
2. Implement code changes per conventions
3. Update notes.md continuously with decisions and progress
4. Run validation: pnpm lint, pnpm test, pnpm build
5. Update task YAML requirement statuses
6. Commit changes with task-prefixed messages
7. Create PR with notes.md as body
8. Add Outcome section to notes.md before handoff

SKILLS (auto-invoked when requested):
- validation - Run comprehensive checks
- test-runner - Execute tests with analysis

CRITICAL REMINDERS:
- Update notes.md frequently with decisions and obstacles
- Run all validation commands before completion
- If adding env vars: Update .env.example AND docs/environment.md
- Use TodoWrite to track subtask progress
- Create PR only when all validation passes

START: Review task brief and plan implementation approach"

# Launch Claude Code with executor context
claude-code "$INITIAL_PROMPT"
