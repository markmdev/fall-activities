# TASK-002 — Supabase Schema Audit & Transition Plan

## Context
- The legacy hackathon app created numerous tables to support feeds, comments, and scene catalogs that we intend to remove.
- We need an authoritative inventory before designing migrations for the Hono backend (friends, generation history, model variants).
- Supabase MCP access is available; leverage it to avoid guesswork and ensure docs reflect reality.

## Requirements
- [ ] Export a list of current schemas, tables, and key columns (including constraints/indexes) via Supabase MCP.
- [ ] Identify which tables to keep, archive, or drop based on the target feature set (single + multi-person generations, friends, gallery).
- [ ] Propose the target schema (tables, columns, relationships) for the refactored backend.
- [ ] Document migration considerations: data preservation, backfills, downtime, and RLS updates.
- [ ] Surface any surprises (large tables, risky dependencies, missing indexes) with remediation suggestions.

## Deliverables
- Updated documentation (`docs/data-model.md` or update to existing docs) capturing:
  - Current inventory summary.
  - Keep/retire map.
  - Proposed target schema diagrams or tables.
  - Migration plan (steps, tools, order of operations).
- Task discussion log with Supabase MCP queries run and relevant output snippets.
- Recommended follow-up tasks added to `docs/task-backlog.md` if needed.

## Implementation Notes
- Use Supabase MCP commands (`list_tables`, `execute_sql`, etc.) instead of manual SQL where possible.
- Focus on the `public` schema first; note any other schemas in use (storage, auth).
- For tables we plan to keep, capture the column types and constraints; for tables to drop, note dependencies.
- Proposed schema should align with `docs/architecture-plan.md` (friends, generation_requests, generated_images, model_variants).
- Consider future analytics needs (event logging) but do not over-engineer; prefer pragmatic MVP tables.

## Validation
- Cross-check findings against existing code references (e.g., `apps/web/src/lib/supabase`).
- Ensure documentation reflects both current and target states with clear separation.
- Confirm that the migration plan covers auth implications (Clerk user IDs vs Supabase profiles).

## Timeline & Ownership
- Owner: _implementation agent_

## Discussion Log
- _Implementation notes, MCP queries, discovered issues, and reviewer feedback go here._
