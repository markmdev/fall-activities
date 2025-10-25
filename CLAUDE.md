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

### Claude Code Features

**Slash Commands** (available in any session):
- `/task-create <description>` - Generate comprehensive task brief
- `/task-status [TASK-ID|all]` - Check task progress
- `/task-publish TASK-###` - Prepare git worktree

**Agent Skills** (auto-invoked):
- `validation` - Run lint, test, build with comprehensive reporting
- `test-runner` - Execute and analyze tests with coverage
- `memory-curator` - Manage architectural decision log (CTO-only)

**Progress Tracking**:
- TodoWrite tool shows real-time implementation progress
- Track validation steps and blockers
- Visualize multi-step workflows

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
- `@docs/agent-collaboration.md` - Multi-agent coordination
- `@docs/agent-ops-guide.md` - Human operator procedures

### Workflow Example

```bash
# 1. Start CTO session for strategic planning
./cto.sh

# 2. Create new task
/task-create Implement Redis caching for API responses

# 3. Prepare task for execution
/task-publish TASK-009

# 4. Delegate to executor (or launch executor directly)
"Delegate TASK-009 to executor agent"
# Or: cd ../task-009-redis && ./executor.sh TASK-009

# 5. After implementation, review work
"Delegate TASK-009 to reviewer agent"
# Or: cd ../task-009-redis && ./reviewer.sh TASK-009

# 6. Update memory with insights
"Update memory.jsonl with Redis caching decision and rationale"

# 7. Human operator merges PR
```

## Content Workflow Tips

Prompt copy edits should update both `apps/web/prompts/` and any surfaced strings in `apps/web/src/components/*`. Asset updates belong in `apps/web/public` with logical names. We no longer maintain reference scene catalogs—focus static content on brand assets while model inputs come from user selfies and avatars.

## Migration from Codex

Original Codex documentation preserved in `codex-agent-docs/` and `codex-prompts/` for reference. Current system uses Claude Code native features with enhanced capabilities:
- Native agent delegation via Task tool
- Real-time progress tracking with TodoWrite
- Auto-invoked skills for validation and testing
- Slash commands for common operations
- Better context management and tool permissions
