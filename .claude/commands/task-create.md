---
description: Create a new task with structured brief and folder setup
---

Create a new task folder and YAML brief for task: $ARGUMENTS

## Instructions

1. Determine the next task ID by checking existing tasks in `agent-work/tasks/`
2. Create the task folder structure at `agent-work/tasks/TASK-###/`
3. Generate a comprehensive task brief based on the description provided
4. Initialize the following files:
   - `TASK-###.yaml` - Task brief with requirements, deliverables, and validation
   - `notes.md` - Empty executor notes file
   - `review.md` - Empty review file
   - `patch.diff` - Empty diff file

## Task Brief Template

Use this structure for the YAML:
```yaml
id: TASK-###
title: [Concise descriptive title based on $ARGUMENTS]
status: pending
summary: |
  [Why this task exists and its strategic importance]

requirements:
  - id: R1
    description: [Clear acceptance criterion]
    status: todo
  - id: R2
    description: [Another requirement]
    status: todo

deliverables:
  - [Specific code or documentation output with path]

implementation_notes:
  - [Architectural constraints or guidelines]
  - [Technical considerations]
  - [API documentation links if relevant]

validation:
  commands:
    - pnpm lint
    - pnpm test
    - pnpm build
  manual_steps:
    - [Manual QA procedure if needed]

resources:
  docs:
    - [Relevant documentation paths]
  code_paths:
    - [Files likely to be modified]

review:
  checklist: agent-work/review-checklist.md
```

## Notes Template

Create `notes.md` with:
```markdown
# Executor Notes for TASK-###

## Approach
[To be filled by executor]

## Changes Made
[To be filled by executor]

## Validation Results
[To be filled by executor]

## Obstacles & Solutions
[To be filled by executor]

## Outcome
[To be filled by executor]
```

## Review Template

Create `review.md` with:
```markdown
# Review for TASK-###

[To be filled by reviewer]
```

After creating the task:
1. Confirm the task folder and files were created successfully
2. Display the task ID and title
3. Suggest next step: `/task-publish TASK-###` to prepare worktree