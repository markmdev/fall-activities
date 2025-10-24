# Repository Guidelines

## Project Structure & Module Organization
The Next.js App Router lives in `src/app`, with route handlers and layouts grouped by feature. Shared UI sits in `src/components`, organized into folders such as `generate`, `image`, and `ui` for atomic pieces. Hooks that encapsulate data fetching and client logic live in `src/hooks`, while `src/lib` holds service clients and utilities. Domain types are centralized in `src/types`. Static assets and fonts reside in `public`, prompt templates in `prompts`, and reference copy inside `docs` and `references`. Use `scripts/generate-reference-scenes.ts` when updating the curated scene catalog.

## Build, Test, and Development Commands
Install dependencies with `npm install`. Run `npm run dev` for the local development server at `http://localhost:3000`. Use `npm run build` to produce an optimized production bundle and `npm run start` to preview that build. Lint the project with `npm run lint`, which applies the flat ESLint configuration derived from `next/core-web-vitals`. Always run `npm run lint` and `npm run build` before opening a pull request to catch regressions early.

## Coding Style & Naming Conventions
Author components and routes in TypeScript, exporting default Next.js components from PascalCase files (e.g., `ActivityImageWizard.tsx`). Name hooks with the `useExample` pattern and place shared variants in `src/hooks`. Prefer Tailwind utility classes, merging variants with `tailwind-merge` and `clsx`. Follow the lint rules for import ordering and unused values; no separate formatter runs, so keep two-space indentation consistent with existing files. Server-side code should live in clearly named helpers inside `src/lib`, and avoid direct API calls from client components.

## Testing Guidelines
There is no dedicated test runner yet, so rely on `npm run lint`, `npm run build`, and manual smoke tests across the generate and feed flows. When you add automated coverage, mirror Next.js community patterns: place component specs alongside the source as `ComponentName.test.tsx` and exercise UI through React Testing Library (preferred). Document any new testing scripts in `package.json` and ensure they run headlessly in CI.

## Commit & Pull Request Guidelines
Commit history uses imperative, sentence-style summaries (e.g., `Add webcam fallback for creators`). Keep messages focused on one change-set, add details in the body when touching prompts or scripts, and avoid emojis. For pull requests, include: 1) a concise purpose statement, 2) screenshots or generated image samples when UI changes, 3) notes on any new environment variables or scripts, and 4) confirmation that `npm run lint` and `npm run build` pass. Link related issues and call out follow-up work if scope is split.

## Content Workflow Tips
Prompt copy edits should update both `prompts/` and any surfaced strings in `src/components/*`. Asset updates belong in `public` with logical names (`seasonal/diwali-lantern.png`). When adjusting scene definitions, regenerate metadata via `npm run ts-node scripts/generate-reference-scenes.ts` and commit the refreshed outputs alongside documentation updates in `docs/`.
