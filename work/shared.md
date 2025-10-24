# Shared Agent Instructions

## Environment Basics
- Use `pnpm` commands for install/build/test once the workspace migration lands. Until then, default to `npm`.
- Never remove or rewrite files outside the scope of the assigned task without explicit approval in the task brief.
- Avoid destructive git commands (`reset --hard`, `clean -fd`) unless the CTO agent signs off.

## Coding Guidelines
- TypeScript first; treat `any` as a last resort and justify its use.
- Keep UI components modular; prefer colocated styles via Tailwind classes.
- All API interactions should flow through typed clients (generated from Hono OpenAPI) once available.
- Document non-obvious logic with short comments; rely on well-named functions and utilities otherwise.

## Testing Expectations
- Run relevant unit/integration tests before handing work back. If the suite is not ready, outline manual QA performed.
- Capture test commands and summarize results in the task file (pass/fail, errors seen).

## Communication
- Record every assumption, trade-off, and TODO in the task file so reviewers have full context.
- Tag risky areas or follow-up work with `TODO:` comments in code and mirror them in the task doc.
- If blocked, pause coding and add a “Blockers” section with proposed options; wait for CTO guidance.

## Delivery Checklist
- [ ] Acceptance criteria met and documented.
- [ ] Tests run (or rationale for skipping) logged.
- [ ] Files touched listed with brief rationale.
- [ ] Follow-up tasks captured in backlog or task file.
- [ ] Ready for review note left for CTO agent.
