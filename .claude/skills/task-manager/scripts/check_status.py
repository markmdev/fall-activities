#!/usr/bin/env python3
"""
Check status of one or all tasks.

Usage:
    python check_status.py TASK-009     # Single task
    python check_status.py all          # All tasks
"""

import sys
import subprocess
from pathlib import Path
from helpers import (
    get_project_root,
    read_task_yaml,
    list_all_tasks,
    validate_task_id,
    calculate_progress,
    get_progress_percentage
)

def get_git_branch_info(task_id: str) -> dict:
    """Get git branch and PR information for a task."""
    task_id_lower = task_id.lower()

    # Check if branch exists locally
    try:
        result = subprocess.run(
            ['git', 'branch', '--list', f'{task_id_lower}-*'],
            capture_output=True,
            text=True,
            check=False
        )
        branch = result.stdout.strip().lstrip('* ').strip() if result.stdout else None
    except:
        branch = None

    # Check if worktree exists
    worktree = None
    if branch:
        worktree_path = Path(f"../{branch}")
        if worktree_path.exists():
            worktree = str(worktree_path)

    # Try to find PR using gh CLI
    pr_info = None
    try:
        result = subprocess.run(
            ['gh', 'pr', 'list', '--search', task_id, '--json', 'number,title,state,url'],
            capture_output=True,
            text=True,
            check=False
        )
        if result.returncode == 0 and result.stdout.strip():
            import json
            prs = json.loads(result.stdout)
            if prs:
                pr_info = prs[0]  # Get first matching PR
    except:
        pass

    return {
        'branch': branch,
        'worktree': worktree,
        'pr': pr_info
    }

def check_single_task(task_id: str, detailed: bool = True) -> None:
    """Check status of a single task."""
    root = get_project_root()
    task_dir = root / "agent-work" / "tasks" / task_id

    if not task_dir.exists():
        print(f"❌ Task {task_id} not found")
        return

    # Read task YAML
    try:
        task_data = read_task_yaml(task_id)
    except Exception as e:
        print(f"❌ Error reading {task_id}: {e}")
        return

    # Get git/PR info
    git_info = get_git_branch_info(task_id)

    # Print header
    print(f"\n{'=' * 70}")
    print(f"Task: {task_id}")
    print(f"Title: {task_data.get('title', 'N/A')}")
    print(f"Status: {task_data.get('status', 'unknown')}")
    print(f"{'=' * 70}")

    # Requirements progress
    requirements = task_data.get('requirements', [])
    if requirements:
        done, total = calculate_progress(requirements)
        percentage = get_progress_percentage(requirements)
        print(f"\n📊 Requirements Progress: {done}/{total} ({percentage}%)")

        if detailed:
            print("\nRequirements:")
            for req in requirements:
                req_id = req.get('id', '?')
                desc = req.get('description', 'No description')
                status = req.get('status', 'unknown')

                status_icon = {
                    'done': '✅',
                    'in-progress': '🔄',
                    'todo': '⏳',
                    'blocked': '🚫'
                }.get(status, '❓')

                print(f"  {status_icon} {req_id}: {desc} ({status})")

    # Git/worktree info
    if git_info['branch']:
        print(f"\n🌳 Branch: {git_info['branch']}")
    if git_info['worktree']:
        print(f"📁 Worktree: {git_info['worktree']}")

    # PR info
    if git_info['pr']:
        pr = git_info['pr']
        print(f"\n🔗 Pull Request: #{pr['number']} - {pr['state']}")
        print(f"   {pr['url']}")

    # Notes check
    notes_file = task_dir / "notes.md"
    if notes_file.exists() and notes_file.stat().st_size > 100:
        print(f"\n📝 Notes: Updated (see {notes_file})")

    # Review check
    review_file = task_dir / "review.md"
    if review_file.exists() and review_file.stat().st_size > 100:
        print(f"✅ Review: Completed (see {review_file})")

    print()

def check_all_tasks() -> None:
    """Check status of all tasks."""
    tasks = list_all_tasks()

    if not tasks:
        print("No tasks found")
        return

    print(f"\n{'=' * 90}")
    print(f"Task Overview ({len(tasks)} tasks)")
    print(f"{'=' * 90}")
    print(f"{'ID':<12} {'Title':<35} {'Status':<15} {'Progress':<10} {'PR'}")
    print(f"{'-' * 90}")

    for task_id in tasks:
        try:
            task_data = read_task_yaml(task_id)
            git_info = get_git_branch_info(task_id)

            title = task_data.get('title', 'N/A')
            if len(title) > 32:
                title = title[:29] + "..."

            status = task_data.get('status', 'unknown')

            requirements = task_data.get('requirements', [])
            progress = f"{get_progress_percentage(requirements)}%" if requirements else "N/A"

            pr = ""
            if git_info['pr']:
                pr = f"#{git_info['pr']['number']}"

            print(f"{task_id:<12} {title:<35} {status:<15} {progress:<10} {pr}")

        except Exception as e:
            print(f"{task_id:<12} ERROR: {str(e)[:60]}")

    print(f"{'-' * 90}")

    # Summary
    try:
        statuses = {}
        for task_id in tasks:
            task_data = read_task_yaml(task_id)
            status = task_data.get('status', 'unknown')
            statuses[status] = statuses.get(status, 0) + 1

        print("\nSummary:")
        for status, count in sorted(statuses.items()):
            print(f"  - {status}: {count}")
    except:
        pass

    print()

def main():
    """Main entry point."""
    if len(sys.argv) < 2:
        print("Usage: python check_status.py [TASK-ID|all]", file=sys.stderr)
        print("\nExamples:", file=sys.stderr)
        print("  python check_status.py TASK-009", file=sys.stderr)
        print("  python check_status.py all", file=sys.stderr)
        sys.exit(1)

    arg = sys.argv[1].upper()

    try:
        if arg == "ALL":
            check_all_tasks()
        elif validate_task_id(arg):
            check_single_task(arg)
        else:
            print(f"❌ Invalid task ID format: {arg}", file=sys.stderr)
            print("Expected format: TASK-### (e.g., TASK-009)", file=sys.stderr)
            sys.exit(1)

    except Exception as e:
        print(f"❌ Error: {e}", file=sys.stderr)
        sys.exit(1)

if __name__ == "__main__":
    main()
