# Repository Guidelines

## Project Structure & Module Organization
We use a pnpm workspace with Turborepo. Apps live under `apps/*` and shared packages under `packages/*`. The Next.js App Router lives in `apps/web/src/app`, with route handlers and layouts grouped by feature. Shared UI sits in `apps/web/src/components`, organized into folders such as `generate`, `image`, and `ui` for atomic pieces. Hooks that encapsulate data fetching and client logic live in `apps/web/src/hooks`, while `apps/web/src/lib` holds service clients and utilities. Domain types are centralized in `apps/web/src/types`. Static assets and fonts reside in `apps/web/public`, prompt templates in `apps/web/prompts`, and reference copy inside `docs` and `references`.

## Build, Test, and Development Commands
Install dependencies with `pnpm install`. Run `pnpm dev` (Turbo shortcut for `pnpm --filter web dev`) for the local development server at `http://localhost:3000`. Use `pnpm build` to produce an optimized production bundle and `pnpm --filter web start` to preview that build. Lint the project with `pnpm lint`, which fan-outs through Turborepo. Always run `pnpm lint` and `pnpm build` before opening a pull request to catch regressions early.

## Coding Style & Naming Conventions
Author components and routes in TypeScript, exporting default Next.js components from PascalCase files (e.g., `ActivityImageWizard.tsx`). Name hooks with the `useExample` pattern and place shared variants in `apps/web/src/hooks`. Prefer Tailwind utility classes, merging variants with `tailwind-merge` and `clsx`. Follow the lint rules for import ordering and unused values; no separate formatter runs, so keep two-space indentation consistent with existing files. Server-side code should live in clearly named helpers inside `apps/web/src/lib`, and avoid direct API calls from client components.

## Testing Guidelines
There is no dedicated test runner yet, so rely on `pnpm lint`, `pnpm build`, and manual smoke tests across the generate and feed flows. When you add automated coverage, mirror Next.js community patterns: place component specs alongside the source as `ComponentName.test.tsx` and exercise UI through React Testing Library (preferred). Document any new testing scripts in `package.json` and ensure they run headlessly in CI.

## Commit & Pull Request Guidelines
Commit history uses imperative, sentence-style summaries (e.g., `Add webcam fallback for creators`). Keep messages focused on one change-set, add details in the body when touching prompts or scripts, and avoid emojis. For pull requests, include: 1) a concise purpose statement, 2) screenshots or generated image samples when UI changes, 3) notes on any new environment variables or scripts, and 4) confirmation that `pnpm lint` and `pnpm build` pass. Link related issues and call out follow-up work if scope is split.

## Multi-Agent Workflow
Operational docs for agents live in `agent-work/`. Each task has its own folder (`agent-work/tasks/TASK-###/`) containing the YAML brief, executor notes, patch diff, and review log. Global guidance lives in `conventions.md`, while reviewer expectations are in `agent-work/review-checklist.md`. Use `agentctl.sh` to launch the appropriate agent prompt when working on or reviewing tasks.

## Content Workflow Tips
Prompt copy edits should update both `apps/web/prompts/` and any surfaced strings in `apps/web/src/components/*`. Asset updates belong in `apps/web/public` with logical names. We no longer maintain reference scene catalogs—focus static content on brand assets while model inputs come from user selfies and avatars.
