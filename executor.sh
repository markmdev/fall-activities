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

You are now operating as the Executor agent for ${TASK_ID}.

Your workflow:
1. Read the task brief requirements carefully
2. Implement code changes following conventions
3. Update notes.md with your progress and decisions
4. Run validation commands (pnpm lint, test, build)
5. Generate patch.diff: git diff origin/main...HEAD > agent-work/tasks/${TASK_ID}/patch.diff
6. Update task YAML statuses
7. Commit changes and create PR
8. Add Outcome section to notes.md

Remember: Update notes.md frequently, run validation before completion, and create PR when ready.

Begin by reviewing the task brief and planning your approach."

# Launch Claude Code with executor context
claude-code "$INITIAL_PROMPT"
