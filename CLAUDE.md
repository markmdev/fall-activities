# Repository Guidelines (Claude Code)

## Project Structure & Module Organization

We use a pnpm workspace with Turborepo. Apps live under `apps/*` and shared packages under `packages/*`. The Next.js App Router lives in `apps/web/src/app`, with route handlers and layouts grouped by feature. Shared UI sits in `apps/web/src/components`, organized into folders such as `generate`, `image`, and `ui` for atomic pieces. Hooks that encapsulate data fetching and client logic live in `apps/web/src/hooks`, while `apps/web/src/lib` holds service clients and utilities. Domain types are centralized in `apps/web/src/types`. Static assets and fonts reside in `apps/web/public`, prompt templates in `apps/web/prompts`, and reference copy inside `docs` and `references`.

## Build, Test, and Development Commands

Install dependencies with `pnpm install`. Run `pnpm dev` (Turbo shortcut for `pnpm --filter web dev`) for the local development server at `http://localhost:3000`. Use `pnpm build` to produce an optimized production bundle and `pnpm --filter web start` to preview that build. Lint the project with `pnpm lint`, which fan-outs through Turborepo. Always run `pnpm lint` and `pnpm build` before opening a pull request to catch regressions early.

## Coding Style & Naming Conventions

Author components and routes in TypeScript, exporting default Next.js components from PascalCase files (e.g., `ActivityImageWizard.tsx`). Name hooks with the `useExample` pattern and place shared variants in `apps/web/src/hooks`. Prefer Tailwind utility classes, merging variants with `tailwind-merge` and `clsx`. Follow the lint rules for import ordering and unused values; no separate formatter runs, so keep two-space indentation consistent with existing files. Server-side code should live in clearly named helpers inside `apps/web/src/lib`, and avoid direct API calls from client components.

## Testing Guidelines

There is no dedicated test runner yet, so rely on `pnpm lint`, `pnpm build`, and manual smoke tests across the generate and feed flows. When you add automated coverage, mirror Next.js community patterns: place component specs alongside the source as `ComponentName.test.tsx` and exercise UI through React Testing Library (preferred). Document any new testing scripts in `package.json` and ensure they run headlessly in CI.

## Commit & Pull Request Guidelines

Commit history uses imperative, sentence-style summaries (e.g., `TASK-009 add webcam fallback for creators`). Keep messages focused on one change-set, add details in the body when touching prompts or scripts, and avoid emojis. For pull requests, include: 1) a concise purpose statement, 2) screenshots or generated image samples when UI changes, 3) notes on any new environment variables or scripts, and 4) confirmation that `pnpm lint` and `pnpm build` pass. Link related issues and call out follow-up work if scope is split.

## Claude Code Multi-Agent Workflow

### Overview

We use Claude Code's native features for multi-agent development. Three specialized agents work together:

- **CTO Agent** (Main Session) - Strategic planning, task creation, memory curation
- **Executor Agent** (Subagent or Direct) - Implementation, testing, PR creation
- **Reviewer Agent** (Subagent or Direct) - QA validation, security review, approval

### Agent Launch Methods

**Start CTO Session** (strategic work):
```bash
./cto.sh
```

**Start Executor Session** (implementation):
```bash
cd ../task-009-feature
./executor.sh TASK-009
```

**Start Reviewer Session** (validation):
```bash
cd ../task-009-feature
./reviewer.sh TASK-009
```

**Or delegate from CTO session**:
```
"Delegate TASK-009 to executor agent for implementation"
"Delegate TASK-009 to reviewer agent for validation"
```

### Task Structure

Each task lives in `agent-work/tasks/TASK-###/` containing:
- `TASK-###.yaml` - Task brief with requirements and validation criteria
- `notes.md` - Executor implementation log and decisions
- `patch.diff` - Unified diff of changes
- `review.md` - Reviewer findings and verdict

### Available Skills

**task-manager** (CTO-only)
- Scripts: `create_task.py`, `publish_task.sh`, `check_status.py`
- Guides: `CREATION-GUIDE.md`, `PUBLISHING-GUIDE.md`, `STATUS-GUIDE.md`
- Template: `templates/task.yaml.template`
- Use for: task creation, publishing, status tracking

**validation** (all agents)
- Script: `.claude/skills/validation/scripts/run_validation.sh`
- Executes: lint, type-check, test, build, security audit
- Returns: structured pass/fail report with error details
- Use for: code quality verification before review/merge

**test-runner** (all agents)
- Execute test suites with coverage analysis
- Report: pass/fail, coverage %, performance metrics
- Use for: test execution and analysis

**memory-curator** (CTO-only)
- Templates: `templates/memory-entry.json`, `templates/example-entry.json`
- Append to: `memory.jsonl` (JSONL format)
- Required fields: id, timestamp, author, summary, tags, links
- Use for: documenting architectural decisions

**Progress Tracking**
Use TodoWrite tool to:
- Break work into trackable subtasks
- Mark items: in-progress, completed, blocked
- Show real-time progress to user

### Configuration

Agent configurations:
- **Agents**: `.claude/agents/` - Executor and Reviewer subagents
- **Skills**: `.claude/skills/` - Reusable capabilities
- **Commands**: `.claude/commands/` - Custom slash commands
- **Prompts**: `prompts/` - Main session agent prompts

### Documentation

Key reference materials:
- `@conventions.md` - Development standards and workflow
- `@project.yaml` - Infrastructure configuration
- `@workspace.map.json` - Quick directory reference
- `@memory.jsonl` - Architectural decision log
- `@docs/README.md` - Documentation Index (Review it, so you can what docs you can access)

### CTO Workflow

When user requests task creation:
```bash
# 1. Run script
python .claude/skills/task-manager/scripts/create_task.py

# 2. Fill YAML from templates/task.yaml.template
# Include: title, summary (context/impact/alignment), 3-6 requirements, deliverables, validation

# 3. Publish task
bash .claude/skills/task-manager/scripts/publish_task.sh TASK-009

# 4. Report to user
"Task TASK-009 published. Worktree: ../task-009-redis-caching
Delegate: 'Delegate TASK-009 to executor agent'
Direct: cd ../task-009-redis-caching && ./executor.sh TASK-009"
```

### Executor Workflow

In task worktree:
```bash
# 1. Read task brief
Read agent-work/tasks/TASK-009/TASK-009.yaml

# 2. Implement requirements
# Update requirement statuses in YAML as you progress

# 3. Run validation
bash .claude/skills/validation/scripts/run_validation.sh

# 4. Document work
# Update notes.md with decisions, obstacles, validation results

# 5. Create PR
git push origin HEAD
gh pr create --title "TASK-009 Implement Redis caching" \
  --body-file agent-work/tasks/TASK-009/notes.md
```

### Reviewer Workflow

In task worktree:
```bash
# 1. Review code changes
git diff origin/main...HEAD

# 2. Run validation
bash .claude/skills/validation/scripts/run_validation.sh

# 3. Document findings in review.md
# Include: code quality, validation results, requirements compliance, security

# 4. Approve or request changes
# Update task status in YAML
```

### Memory Update (CTO)

After significant decisions:
```bash
# Use templates/memory-entry.json
# Append to memory.jsonl with: id, timestamp, author, summary, tags, links
```