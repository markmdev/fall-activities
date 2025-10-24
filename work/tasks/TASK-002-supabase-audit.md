# TASK-002 — Supabase Schema Audit & Transition Plan

## Context
- The legacy hackathon app created numerous tables to support feeds, comments, and scene catalogs that we intend to remove.
- We need an authoritative inventory before designing migrations for the Hono backend (friends, generation history, model variants).
- Supabase MCP access is available; leverage it to avoid guesswork and ensure docs reflect reality.

## Requirements
- [x] Export a list of current schemas, tables, and key columns (including constraints/indexes) via Supabase MCP.
- [x] Identify which tables to keep, archive, or drop based on the target feature set (single + multi-person generations, friends, gallery).
- [x] Propose the target schema (tables, columns, relationships) for the refactored backend.
- [x] Document migration considerations: data preservation, backfills, downtime, and RLS updates.
- [x] Surface any surprises (large tables, risky dependencies, missing indexes) with remediation suggestions.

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
- [x] Cross-check findings against existing code references (e.g., `apps/web/src/lib/supabase`).
- [x] Ensure documentation reflects both current and target states with clear separation.
- [x] Confirm that the migration plan covers auth implications (Clerk user IDs vs Supabase profiles).

## Timeline & Ownership
- Owner: _implementation agent_

## Discussion Log
- Ran `supabase.list_tables` for `public` schema to capture current tables, columns, row counts, and foreign keys.
- Queried `pg_indexes` via `supabase.execute_sql` to enumerate primary/secondary indexes across public tables.
- Queried custom enums (`friendship_status`, `generation_type`) to document available values.
- Reviewed `apps/web/src/app/api/*` handlers and hooks referencing `likes`, `comments`, `activities` to confirm deprecation scope.
- Auth & RLS: confirmed no tables have RLS enabled and noted Clerk ↔ Supabase linkage via `clerk_user_id`.

## CTO Review
- ✅ Current-state inventory lines up with Supabase MCP snapshot (validated via `supabase.list_tables`).
- ✅ Proposed schema matches architecture goals (requests/assets split, participants table rename, model variants).
- ⚠️ Follow-up: schedule migration tasks for renaming tables (`source_photos` → `profile_photos`, etc.) and implementing RLS.
- 📌 Marking TASK-002 complete; roadmap and backlog updated.
