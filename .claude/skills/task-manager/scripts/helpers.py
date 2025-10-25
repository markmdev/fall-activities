#!/usr/bin/env python3
"""
Shared utilities for task-manager Skill scripts.
"""

import os
import re
import yaml
from pathlib import Path
from typing import Dict, List, Optional, Tuple
from datetime import datetime

def get_project_root() -> Path:
    """Get the project root directory (where agent-work/ exists)."""
    current = Path.cwd()

    # Check if we're already at project root
    if (current / "agent-work").exists():
        return current

    # Check parent directories
    for parent in current.parents:
        if (parent / "agent-work").exists():
            return parent

    raise FileNotFoundError("Could not find project root (no agent-work/ folder found)")

def get_next_task_id() -> str:
    """Determine the next available task ID."""
    root = get_project_root()
    tasks_dir = root / "agent-work" / "tasks"

    if not tasks_dir.exists():
        raise FileNotFoundError(f"Tasks directory not found: {tasks_dir}")

    # Find all existing task IDs
    task_ids = []
    for item in tasks_dir.iterdir():
        if item.is_dir() and item.name.startswith("TASK-"):
            match = re.match(r'TASK-(\d+)', item.name)
            if match:
                task_ids.append(int(match.group(1)))

    # Return next ID
    if not task_ids:
        return "TASK-001"

    next_id = max(task_ids) + 1
    return f"TASK-{next_id:03d}"

def read_task_yaml(task_id: str) -> Dict:
    """Read and parse task YAML file."""
    root = get_project_root()
    yaml_path = root / "agent-work" / "tasks" / task_id / f"{task_id}.yaml"

    if not yaml_path.exists():
        raise FileNotFoundError(f"Task YAML not found: {yaml_path}")

    with open(yaml_path, 'r') as f:
        return yaml.safe_load(f)

def write_task_yaml(task_id: str, data: Dict) -> None:
    """Write task YAML file."""
    root = get_project_root()
    yaml_path = root / "agent-work" / "tasks" / task_id / f"{task_id}.yaml"

    with open(yaml_path, 'w') as f:
        yaml.dump(data, f, default_flow_style=False, sort_keys=False)

def task_exists(task_id: str) -> bool:
    """Check if a task exists."""
    root = get_project_root()
    task_dir = root / "agent-work" / "tasks" / task_id
    return task_dir.exists() and (task_dir / f"{task_id}.yaml").exists()

def list_all_tasks() -> List[str]:
    """Get list of all task IDs."""
    root = get_project_root()
    tasks_dir = root / "agent-work" / "tasks"

    if not tasks_dir.exists():
        return []

    tasks = []
    for item in tasks_dir.iterdir():
        if item.is_dir() and item.name.startswith("TASK-") and not item.name.endswith("template"):
            tasks.append(item.name)

    return sorted(tasks)

def slugify(text: str) -> str:
    """Convert text to URL-safe slug."""
    # Convert to lowercase
    text = text.lower()
    # Replace spaces and underscores with hyphens
    text = re.sub(r'[\s_]+', '-', text)
    # Remove non-alphanumeric characters except hyphens
    text = re.sub(r'[^a-z0-9-]+', '', text)
    # Remove leading/trailing hyphens
    text = text.strip('-')
    # Collapse multiple hyphens
    text = re.sub(r'-+', '-', text)
    # Limit length
    return text[:50]

def generate_slug_from_title(title: str) -> str:
    """Generate a slug from task title."""
    return slugify(title)

def get_iso_timestamp() -> str:
    """Get current time as ISO 8601 timestamp."""
    return datetime.utcnow().strftime('%Y-%m-%dT%H:%M:%SZ')

def calculate_progress(requirements: List[Dict]) -> Tuple[int, int]:
    """Calculate requirements completion (done, total)."""
    if not requirements:
        return (0, 0)

    done = sum(1 for req in requirements if req.get('status') == 'done')
    total = len(requirements)
    return (done, total)

def get_progress_percentage(requirements: List[Dict]) -> int:
    """Get completion percentage for requirements."""
    done, total = calculate_progress(requirements)
    if total == 0:
        return 0
    return int((done / total) * 100)

def validate_task_id(task_id: str) -> bool:
    """Validate task ID format."""
    pattern = r'^TASK-\d{3}$'
    return bool(re.match(pattern, task_id))

def ensure_directory(path: Path) -> None:
    """Ensure directory exists, creating if necessary."""
    path.mkdir(parents=True, exist_ok=True)

def read_template(filename: str) -> str:
    """Read a template file from templates/ directory."""
    script_dir = Path(__file__).parent
    template_path = script_dir.parent / "templates" / filename

    if not template_path.exists():
        raise FileNotFoundError(f"Template not found: {template_path}")

    with open(template_path, 'r') as f:
        return f.read()

def get_task_dir(task_id: str) -> Path:
    """Get the path to a task directory."""
    root = get_project_root()
    return root / "agent-work" / "tasks" / task_id
