#!/usr/bin/env python3
"""
Task creation script - creates folder structure and populates from templates.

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

def load_template(template_name):
    """Load a template file from the templates directory."""
    project_root = get_project_root()
    template_path = project_root / ".claude/skills/task-manager/templates" / template_name

    if not template_path.exists():
        raise FileNotFoundError(f"Template not found: {template_path}")

    return template_path.read_text()

def fill_template(template_content, task_id):
    """Replace placeholders in template with actual task ID."""
    return template_content.replace("TASK-###", task_id)

def create_task_structure():
    """Create task folder structure with template files."""
    # Get next task ID
    task_id = get_next_task_id()

    # Create task directory
    task_dir = get_task_dir(task_id)
    ensure_directory(task_dir)

    # Load and fill templates
    yaml_template = load_template("task.yaml.template")
    notes_template = load_template("notes.md.template")
    review_template = load_template("review.md.template")

    # Fill templates with task ID
    yaml_content = fill_template(yaml_template, task_id)
    notes_content = fill_template(notes_template, task_id)
    review_content = fill_template(review_template, task_id)

    # Write filled templates to task directory
    yaml_path = task_dir / f"{task_id}.yaml"
    yaml_path.write_text(yaml_content)

    notes_path = task_dir / "notes.md"
    notes_path.write_text(notes_content)

    review_path = task_dir / "review.md"
    review_path.write_text(review_content)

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
            print(f"\nFiles created from templates:")
            print(f"  - {task_id}.yaml (populated from template)")
            print(f"  - notes.md (executor template)")
            print(f"  - review.md (reviewer template)")
            print(f"\n✏️  Next: Fill in {task_id}.yaml with specific requirements and details")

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
