## Supabase Data Model Audit

### Current State Snapshot (public schema)
- **profiles** — core identity table keyed by `id` (UUID). Stores Clerk linkage (`clerk_user_id` unique index), display metadata, timestamps. No Row Level Security (RLS) today. Referenced by every other table.
- **source_photos** — selfie uploads keyed by `id` with `profile_id` FK. Tracks storage path, URL, `is_primary`. Indexed on `(profile_id)` and `(profile_id, is_primary)` but no uniqueness constraint to enforce a single primary.
- **friendships** — mutual relationship requests. Columns: `user_id`, `friend_id`, `status` (`friendship_status` enum). Unique index on `(user_id, friend_id)` but no mirror record enforcement or RLS.
- **activities** — static prompt catalog (10 rows) with emoji/prompt text. Downstream FK from `generated_images.activity_id`.
- **generated_images** — final image artifacts. Captures creator, linked activity, prompt, flags like `is_public`, `generation_method`, optional reference-scene metadata. Multiple secondary indexes exist (creator, activity, created_at, is_public). No status tracking for in-progress generations.
- **image_participants** — join table for multi-user generations (image ↔ profile). Unique composite key `(image_id, profile_id)`.
- **likes / comments** — social engagement tables. Each stores FK to `generated_images` and `profiles`. Both lack RLS and power the deprecated feed.

Custom enums present:
- `friendship_status` = `pending | accepted | blocked`
- `generation_type` = `manual | suggested`

### Keep vs. Retire Assessment
| Table / Type | Action | Rationale |
| --- | --- | --- |
| `profiles` | **Keep** (add RLS + audit columns) | Core identity store tied to Clerk users and Supabase auth. |
| `source_photos` | **Keep → rename `profile_photos`** | Still needed for selfie capture; enforce single primary + expiry. |
| `friendships` | **Keep → rename `friend_edges`** | Align with mutual-friends plan; add mirror record enforcement & RLS. |
| `activities` | **Retire** | Prompt catalog moving to curated files / `references`; better handled via config service. |
| `generated_images` | **Refactor** | Split generation request vs. artifacts, add job status, scene metadata normalization. |
| `image_participants` | **Keep → rename `generation_participants`** | Required for multi-person compositions. |
| `likes`, `comments` | **Drop** | Feed/engagement features being removed per roadmap. |
| Enums | **Update** | Replace `generation_type` with explicit `generation_method` values; add enums for request state & model variants. |

### Proposed Target Schema (MVP)
| Table | Key Columns | Notes |
| --- | --- | --- |
| `profiles` | `id PK`, `clerk_user_id UNIQUE`, `username`, `display_name`, `avatar_url`, `metadata JSONB`, timestamps | Add `last_seen_at`, enable RLS (owner can read/update self). |
| `profile_photos` | `id PK`, `profile_id FK`, `storage_path`, `status ENUM('active','purged')`, `captured_at`, `expires_at`, `is_primary` (unique partial index) | Replace `url` with signed URL generation; purge job guided by `expires_at`. |
| `friend_edges` | `id PK`, `owner_id`, `friend_id`, `status ENUM('pending','accepted','blocked')`, `accepted_at` | Store a single directed edge; create materialized mutual view or enforce reciprocity via trigger. |
| `generation_requests` | `id PK`, `creator_id`, `primary_photo_id`, `prompt_template_id` (nullable), `custom_prompt`, `model_variant_id`, `status ENUM('queued','processing','failed','completed')`, `failure_reason`, `requested_at`, `completed_at` | Represents the async job; each request can yield multiple assets. |
| `generation_assets` | `id PK`, `request_id FK`, `storage_path`, `public_url`, `scene_snapshot JSONB`, `visibility ENUM('private','shared')`, `created_at` | Supersedes current `generated_images`; remove public feed flags. |
| `generation_participants` | `id PK`, `request_id FK`, `profile_id FK`, `role ENUM('owner','friend')`, `added_at` | Tracks everyone appearing in the composite, keyed on `(request_id, profile_id)`. |
| `model_variants` | `id PK`, `provider` (`'nano_banana'`, `'flux'`, etc.), `version`, `settings JSONB`, `is_active`, `rollout_weight` | Enables experimentation and analytics. |
| `prompt_templates` | `id PK`, `slug`, `title`, `body`, `category`, `is_active` | Optional table if we migrate prompt curation from markdown files. |

### Migration Considerations
- **Phasing**: create new tables (`generation_requests`, `generation_assets`, `model_variants`, `prompt_templates`) alongside existing ones; backfill from `generated_images` once API serves new shapes.
- **Backfills**: map existing `generated_images` rows into `generation_requests` (one-to-one) and `generation_assets` (output only). Derive participants from `image_participants`. Store legacy activity metadata in `scene_snapshot`.
- **Deprecations**: disable writes to `likes`, `comments`, `activities` (via DB triggers or API), archive data to S3 if needed, then drop tables after feature removal.
- **RLS**: enable owner-based policies on every user-facing table (`profiles`, `profile_photos`, `friend_edges`, `generation_requests`, `generation_assets`, `generation_participants`). Ensure service role bypass works for Hono backend cron jobs.
- **Indexes**: add partial unique index on `profile_photos(profile_id) WHERE is_primary`, composite `(request_id, profile_id)` on `generation_participants`, `(creator_id, status, requested_at)` on `generation_requests` for dashboard queries.
- **Storage alignment**: migrate `storage_path` fields to reference Supabase storage buckets; add cleanup job to purge expired `profile_photos` after generation completes.
- **Auth alignment**: double-check Clerk ↔ Supabase mapping; ensure `clerk_user_id` remains unique and is referenced in API tokens. Update Hono backend to use service role key for cross-table operations once RLS is active.

### Risks & Follow-Up Work
- Large multi-table backfills require batching; consider using Supabase queue workers with idempotent scripts.
- Need a migration script to generate reciprocal friend edges or convert existing rows into new representation.
- Missing indexes on current `generated_images` for `scene_location` / `scene_reference_id` filtering; address during refactor.
- No analytics/event logging tables yet — plan for lightweight `event_logs` later but keep out of MVP scope.
