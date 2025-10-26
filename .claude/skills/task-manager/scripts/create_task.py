#!/usr/bin/env python3
"""
Minimal task creation script - creates folder structure and empty templates.
The agent fills in the content following the Skill instructions.

Usage:
    python create_task.py [--json]

Options:
    --json    Output structured JSON for programmatic use
"""

import sys
import json
from pathlib import Path
from helpers import (
    get_project_root,
    get_next_task_id,
    ensure_directory,
    get_task_dir
)

def create_task_structure():
    """Create task folder structure with empty template files."""
    # Get next task ID
    task_id = get_next_task_id()

    # Create task directory
    task_dir = get_task_dir(task_id)
    ensure_directory(task_dir)

    # Create empty YAML file
    yaml_path = task_dir / f"{task_id}.yaml"
    yaml_path.touch()

    # Create empty notes.md
    notes_path = task_dir / "notes.md"
    notes_path.touch()

    # Create empty review.md
    review_path = task_dir / "review.md"
    review_path.touch()

    return task_id, task_dir

def main():
    """Main entry point."""
    try:
        # Check for JSON output flag
        json_output = "--json" in sys.argv

        task_id, task_dir = create_task_structure()

        if json_output:
            # Structured JSON output for programmatic use
            result = {
                "task_id": task_id,
                "path": str(task_dir),
                "files_created": [
                    f"{task_id}.yaml",
                    "notes.md",
                    "review.md"
                ],
                "next_steps": f"Fill in {task_id}.yaml using template"
            }
            print(json.dumps(result, indent=2))
        else:
            # Human-readable output
            print(f"✅ Task structure created: {task_id}")
            print(f"📁 Location: {task_dir}")
            print(f"\nFiles created:")
            print(f"  - {task_id}.yaml (empty - fill using SKILL template)")
            print(f"  - notes.md (empty)")
            print(f"  - review.md (empty)")
            print(f"\n✏️  Next: Fill in {task_id}.yaml following the task-manager Skill template")

    except Exception as e:
        if "--json" in sys.argv:
            error_result = {
                "error": str(e),
                "status": "failed"
            }
            print(json.dumps(error_result, indent=2), file=sys.stderr)
        else:
            print(f"❌ Error: {e}", file=sys.stderr)
        sys.exit(1)

if __name__ == "__main__":
    main()
