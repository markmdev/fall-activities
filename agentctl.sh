#!/usr/bin/env bash
set -euo pipefail

usage() {
  cat <<'EOF'
Usage:
  agentctl.sh execute TASK_ID [engine]
  agentctl.sh review TASK_ID [engine]
  agentctl.sh cto [engine]

Examples:
  agentctl.sh execute task-001 codex
  agentctl.sh review task-001 codex
  agentctl.sh cto codex

TASK_ID is case-insensitive and should match the folder name in agent-work/tasks.
EOF
}

ensure_task_dir() {
  local task_id="$1"
  local task_dir="agent-work/tasks/${task_id}"
  if [[ ! -d "${task_dir}" ]]; then
    echo "Task directory not found: ${task_dir}" >&2
    exit 1
  fi
}

read_file() {
  local file="$1"
  if [[ -f "${file}" ]]; then
    cat "${file}"
  else
    echo "(missing: ${file})"
  fi
}

ROLE="${1:-}"
if [[ -z "${ROLE}" ]]; then
  usage
  exit 1
fi
shift

ENGINE="${2:-codex}"

case "${ROLE}" in
  execute)
    TASK_INPUT="${1:-}"
    if [[ -z "${TASK_INPUT}" ]]; then
      echo "Missing TASK_ID for execute role." >&2
      usage
      exit 1
    fi
    TASK_ID="$(echo "${TASK_INPUT}" | tr '[:lower:]' '[:upper:]')"
    TASK_DIR="agent-work/tasks/${TASK_ID}"
    ensure_task_dir "${TASK_ID}"

    PROMPT_CONTENT="$(read_file "prompts/executor-agent.md")"
    TASK_BRIEF="$(read_file "${TASK_DIR}/${TASK_ID}.yaml")"
    TASK_NOTES="$(read_file "${TASK_DIR}/notes.md")"
    CONVENTIONS="$(read_file "conventions.md")"
    PROJECT_INFO="$(read_file "project.yaml")"
    COLLAB_DOC="$(read_file "docs/agent-collaboration.md")"
    MEMORY="$(read_file "memory.jsonl")"

    INITIAL_PROMPT="$PROMPT_CONTENT

TASK BRIEF (${TASK_ID}):
${TASK_BRIEF}

CURRENT NOTES:
${TASK_NOTES}

REFERENCE — CONVENTIONS:
${CONVENTIONS}

REFERENCE — PROJECT SNAPSHOT:
${PROJECT_INFO}

AGENT COLLABORATION DOC:
${COLLAB_DOC}

OPS GUIDE:
${OPS_GUIDE}

MEMORY LOG:
${MEMORY}"

Remember: update notes.md, patch.diff, and open a PR before tagging for review."

    "${ENGINE}" "${INITIAL_PROMPT}"
    ;;

  review)
    TASK_INPUT="${1:-}"
    if [[ -z "${TASK_INPUT}" ]]; then
      echo "Missing TASK_ID for review role." >&2
      usage
      exit 1
    fi
    TASK_ID="$(echo "${TASK_INPUT}" | tr '[:lower:]' '[:upper:]')"
    TASK_DIR="agent-work/tasks/${TASK_ID}"
    ensure_task_dir "${TASK_ID}"

    PROMPT_CONTENT="$(read_file "prompts/reviewer-agent.md")"
    TASK_BRIEF="$(read_file "${TASK_DIR}/${TASK_ID}.yaml")"
    TASK_NOTES="$(read_file "${TASK_DIR}/notes.md")"
    PATCH_CONTENT="$(read_file "${TASK_DIR}/patch.diff")"
    CHECKLIST="$(read_file "agent-work/review-checklist.md")"
    CONVENTIONS="$(read_file "conventions.md")"
    PROJECT_INFO="$(read_file "project.yaml")"
    MEMORY="$(read_file "memory.jsonl")"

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

MEMORY LOG:
${MEMORY}"

    "${ENGINE}" "${INITIAL_PROMPT}"
    ;;

  cto)
    PROMPT_CONTENT="$(read_file "prompts/cto-agent.md")"
    PROJECT_INFO="$(read_file "project.yaml")"
    CONVENTIONS="$(read_file "conventions.md")"
    BACKLOG="$(read_file "docs/task-backlog.md")"
    MEMORY="$(read_file "memory.jsonl")"
    WORKSPACE="$(read_file "workspace.map.json")"
    COLLAB_DOC="$(read_file "docs/agent-collaboration.md")"
    OPS_GUIDE="$(read_file "docs/agent-ops-guide.md")"

    INITIAL_PROMPT="$PROMPT_CONTENT

PROJECT SNAPSHOT:
${PROJECT_INFO}

CONVENTIONS:
${CONVENTIONS}

WORKSPACE MAP:
${WORKSPACE}

AGENT COLLABORATION DOC:
${COLLAB_DOC}

OPS GUIDE:
${OPS_GUIDE}

BACKLOG:
${BACKLOG}

MEMORY LOG:
${MEMORY}"

    "${ENGINE}" "${INITIAL_PROMPT}"
    ;;

  *)
    echo "Unknown role: ${ROLE}" >&2
    usage
    exit 1
    ;;
esac
