#!/usr/bin/env bash
set -euo pipefail

# Launch Reviewer agent directly for a specific task
# This is used for QA validation of completed tasks
# Usage: ./reviewer.sh TASK-###

usage() {
  cat <<'EOF'
Usage:
  reviewer.sh TASK-ID

Example:
  reviewer.sh TASK-009

This launches Claude Code with reviewer agent context for the specified task.
You should run this from within the task worktree after execution is complete.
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

# Load reviewer context
PROMPT_CONTENT="$(read_file "prompts/reviewer-agent.md")"
TASK_BRIEF="$(read_file "${TASK_DIR}/${TASK_ID}.yaml")"
TASK_NOTES="$(read_file "${TASK_DIR}/notes.md")"
PATCH_CONTENT="$(read_file "${TASK_DIR}/patch.diff")"
CHECKLIST="$(read_file "agent-work/review-checklist.md")"
CONVENTIONS="$(read_file "conventions.md")"
PROJECT_INFO="$(read_file "project.yaml")"

# Build reviewer context
INITIAL_PROMPT="$PROMPT_CONTENT

TASK BRIEF (${TASK_ID}):
${TASK_BRIEF}

EXECUTOR NOTES:
${TASK_NOTES}

PATCH DIFF:
${PATCH_CONTENT}

REVIEW CHECKLIST:
${CHECKLIST}

REFERENCE — CONVENTIONS:
${CONVENTIONS}

REFERENCE — PROJECT SNAPSHOT:
${PROJECT_INFO}

---

You are now operating as the Reviewer agent for ${TASK_ID}.

Your workflow:
1. Review the task brief and executor's notes
2. Inspect code changes (patch.diff + git diff)
3. Run all validation commands from task YAML
4. Check for security/privacy/performance issues
5. Verify documentation is updated
6. Confirm YAML statuses match reality
7. Document findings in review.md
8. Comment on GitHub PR with verdict
9. Commit review artifacts if modified

Available skills (auto-invoked):
- validation - Run comprehensive validation suite
- test-runner - Execute and analyze tests

Exit criteria:
- APPROVED: All checks pass, ready to merge
- CHANGES REQUESTED: Issues found, needs fixes
- BLOCKED: Critical problems, cannot proceed

Begin by reviewing the executor's work against requirements."

# Launch Claude Code with reviewer context
claude-code "$INITIAL_PROMPT"
