#!/usr/bin/env bash
set -euo pipefail

usage() {
  cat <<'EOF'
Usage:
  ./taskctl.sh publish TASK_ID [slug]

Commit an existing task folder to main, push it, create a worktree/branch for execution,
and copy root/project .env* files into the new worktree.

Arguments:
  TASK_ID   Identifier like TASK-012 (must already exist at agent-work/tasks/TASK-012).
  slug      Optional slug for branch/worktree (defaults to sanitized task title).

Prerequisites:
  - Run from the repository root on the latest `main` branch.
  - The only pending changes should be inside the specified task folder.
  - YAML brief should have the correct id/title.
EOF
}

die() {
  echo "Error: $*" >&2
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

  if [[ "$found" == true ]]; then
    echo "Copied .env* files into ${dest}."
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
  local slug_input="${2:-}"

  [[ "$task_id" =~ ^TASK-[0-9]{3}$ ]] || die "TASK_ID must match TASK-### pattern."

  local current_branch
  current_branch="$(git rev-parse --abbrev-ref HEAD)"
  [[ "$current_branch" == "main" ]] || die "Please run taskctl from the main branch (current: $current_branch)."

  git fetch --quiet origin

  local task_dir="agent-work/tasks/${task_id}"
  [[ -d "$task_dir" ]] || die "Task directory ${task_dir} not found. Create and configure it before running taskctl."

  local yaml_file="${task_dir}/${task_id}.yaml"
  [[ -f "$yaml_file" ]] || die "Expected YAML brief ${yaml_file} not found."

  local title
  title="$(extract_title_from_yaml "$yaml_file")"
  if [[ -z "$title" ]]; then
    die "Could not extract title from ${yaml_file}. Ensure it contains a 'title:' line."
  fi

  local slug
  if [[ -n "$slug_input" ]]; then
    slug="$(sanitize_slug "$slug_input")"
  else
    slug="$(sanitize_slug "$title")"
  fi
  [[ -n "$slug" ]] || slug="$(echo "$task_id" | tr '[:upper:]' '[:lower:]')"

  git add "$task_dir"
  local task_id_lower
  task_id_lower="$(echo "$task_id" | tr '[:upper:]' '[:lower:]')"
  git commit -m "chore(tasks): publish ${task_id_lower} - ${title}"
  git push origin main

  local branch="${task_id_lower}-${slug}"
  local worktree_path="../${branch}"
  if [[ -d "$worktree_path" ]]; then
    echo "Worktree path ${worktree_path} already exists; skipping worktree creation." >&2
  else
    git worktree add "$worktree_path" -b "$branch" main
    echo "Created worktree at ${worktree_path} using branch ${branch}."
    copy_env_files "$worktree_path"
  fi

  cat <<EOF
Task folder published.
- Task folder: ${task_dir}
- Branch/worktree: ${branch} (${worktree_path})
- Commit pushed to origin/main.

Next steps:
1. cd ${worktree_path}
2. Run ./agentctl.sh execute ${task_id} codex (or make) to begin implementation.
EOF
}

COMMAND="${1:-}"
case "$COMMAND" in
  publish)
    TASK_ID="${2:-}"
    SLUG="${3:-}"
    if [[ -z "$TASK_ID" ]]; then
      usage
      exit 1
    fi
    publish_task "$TASK_ID" "$SLUG"
    ;;
  *)
    usage
    exit 1
    ;;
esac
