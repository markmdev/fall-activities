#!/usr/bin/env bash
# Publish a task: commit to main, push, create worktree, copy .env files
#
# Usage: bash publish_task.sh TASK-### [--json]
#
# Options:
#   --json    Output structured JSON for programmatic use

set -euo pipefail

JSON_OUTPUT=false

die() {
  if [[ "$JSON_OUTPUT" == true ]]; then
    echo "{\"error\": \"$*\", \"status\": \"failed\"}" >&2
  else
    echo "❌ Error: $*" >&2
  fi
  exit 1
}

sanitize_slug() {
  echo "$1" | tr '[:upper:]' '[:lower:]' | sed -E 's/[^a-z0-9]+/-/g; s/^-+//; s/-+$//' | sed -E 's/-{2,}/-/g'
}

copy_env_files() {
  local dest="$1"
  local rel target dir
  local found=false
  while IFS= read -r file; do
    rel="${file#./}"
    target="${dest}/${rel}"
    dir="$(dirname "$target")"
    mkdir -p "$dir"
    cp "$file" "$target"
    found=true
  done < <(find . -path "./.git" -prune -o -path "$dest" -prune -o -name ".env*" -type f -print)

  if [[ "$found" == true && "$JSON_OUTPUT" == false ]]; then
    echo "✅ Copied .env* files into ${dest}"
  fi
}

extract_title_from_yaml() {
  local yaml_file="$1"
  python3 - "$yaml_file" <<'PY'
import sys
from pathlib import Path
path = Path(sys.argv[1])
for line in path.read_text().splitlines():
    line = line.strip()
    if line.startswith("title:"):
        print(line.split(":", 1)[1].strip())
        sys.exit(0)
print("")
PY
}

publish_task() {
  local task_id="$1"

  # Validate task ID format
  [[ "$task_id" =~ ^TASK-[0-9]{3}$ ]] || die "TASK_ID must match TASK-### pattern (e.g., TASK-009)"

  # Check we're on main branch
  local current_branch
  current_branch="$(git rev-parse --abbrev-ref HEAD)"
  [[ "$current_branch" == "main" ]] || die "Must be on main branch (current: $current_branch)"

  # Fetch latest from origin
  [[ "$JSON_OUTPUT" == false ]] && echo "🔄 Fetching latest from origin..."
  git fetch --quiet origin

  # Verify task directory exists
  local task_dir="agent-work/tasks/${task_id}"
  [[ -d "$task_dir" ]] || die "Task directory ${task_dir} not found"

  # Verify YAML exists
  local yaml_file="${task_dir}/${task_id}.yaml"
  [[ -f "$yaml_file" ]] || die "Task YAML ${yaml_file} not found"

  # Extract title from YAML
  local title
  title="$(extract_title_from_yaml "$yaml_file")"
  if [[ -z "$title" ]]; then
    die "Could not extract title from ${yaml_file}"
  fi

  # Generate slug from title
  local slug
  slug="$(sanitize_slug "$title")"
  [[ -n "$slug" ]] || slug="$(echo "$task_id" | tr '[:upper:]' '[:lower:]')"

  # Commit task folder to main
  [[ "$JSON_OUTPUT" == false ]] && echo "📝 Committing task folder to main..."
  git add "$task_dir"
  local task_id_lower
  task_id_lower="$(echo "$task_id" | tr '[:upper:]' '[:lower:]')"
  git commit -m "chore(tasks): publish ${task_id_lower} - ${title}"

  # Push to origin
  [[ "$JSON_OUTPUT" == false ]] && echo "⬆️  Pushing to origin/main..."
  git push origin main

  # Create worktree
  local branch="${task_id_lower}-${slug}"
  local worktree_path="../${branch}"

  if [[ -d "$worktree_path" ]]; then
    [[ "$JSON_OUTPUT" == false ]] && echo "⚠️  Worktree ${worktree_path} already exists; skipping creation"
  else
    [[ "$JSON_OUTPUT" == false ]] && echo "🌳 Creating worktree at ${worktree_path}..."
    git worktree add "$worktree_path" -b "$branch" main
    copy_env_files "$worktree_path"
  fi

  # Output results
  if [[ "$JSON_OUTPUT" == true ]]; then
    # Structured JSON output
    cat <<EOF
{
  "task_id": "${task_id}",
  "title": "${title}",
  "worktree_path": "${worktree_path}",
  "branch": "${branch}",
  "status": "published",
  "next_steps": "cd ${worktree_path} && ./executor.sh ${task_id}"
}
EOF
  else
    # Human-readable output
    cat <<EOF

✅ Task published successfully!

Task: ${task_id}
Title: ${title}
Branch: ${branch}
Worktree: ${worktree_path}

Next steps:
  1. cd ${worktree_path}
  2. ./executor.sh ${task_id}
     or
     "Delegate ${task_id} to executor agent for implementation"

The executor will:
  - Implement requirements
  - Run validation
  - Create pull request
EOF
  fi
}

# Main execution
if [[ $# -lt 1 ]]; then
  echo "Usage: bash publish_task.sh TASK-### [--json]" >&2
  echo "" >&2
  echo "Options:" >&2
  echo "  --json    Output structured JSON for programmatic use" >&2
  echo "" >&2
  echo "Example:" >&2
  echo "  bash publish_task.sh TASK-009" >&2
  echo "  bash publish_task.sh TASK-009 --json" >&2
  exit 1
fi

# Parse arguments
TASK_ID="$1"
shift

if [[ "${1:-}" == "--json" ]]; then
  JSON_OUTPUT=true
fi

publish_task "$TASK_ID"
