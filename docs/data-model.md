## Supabase Data Model - Current State (Post-Migration)

### Active Tables (Normalized Schema)
- **profiles** — core identity table keyed by `id` (UUID). Stores Clerk linkage (`clerk_user_id` unique index), display metadata, timestamps. RLS enabled (owner-only access).
- **selfies** — Selfie uploads for generation (renamed from profile_photos for semantic clarity). Each generation has one dedicated selfie linked via `generation_requests.creator_selfie_id`. Selfies are stored permanently for debugging/audit and purged after `expires_at` (privacy compliance). Includes `status` (active/purged) and RLS (owner-only).
- **themes** — seasonal and holiday themes for generation workflows (replaces dropped activities table). Stores `name`, `slug`, `prompt_template`, `description`, `image_url`, `available_from`, `available_until`, `is_active`. Enables themed generation (Halloween, Christmas, Fall Activities, etc.). RLS allows all authenticated users to read active themes.
- **friend_edges** — directed friendship edges with bidirectional enforcement for accepted status. Stores `owner_id`, `friend_id`, `status` (pending/accepted/blocked), `accepted_at`. RLS enabled (owner can view/manage their edges).
- **generation_requests** — async job tracking for image generation. Includes `status` (queued/processing/failed/completed), `failure_reason`, `requested_at`, `completed_at`, `theme_id` (optional seasonal theme). Links to `creator_id`, `primary_photo_id`, `model_variant_id`. RLS enabled (creator-only access).
- **generation_assets** — output artifacts from generation requests. Stores `storage_path`, `public_url`, `scene_snapshot` (JSONB with legacy metadata), `visibility` (private/shared). RLS enables creator + participant access for shared assets.
- **generation_participants** — multi-user composition tracking. Maps profiles to generation requests with `role` (owner/friend). RLS allows creator to manage, participants to view.
- **model_variants** — AI model versions for experimentation. Tracks `provider` (nano_banana/flux/imagen), `version`, `settings` (JSONB), `is_active`, `rollout_weight`. RLS allows all authenticated users to read.
- **generated_images** — LEGACY TABLE retained for backward compatibility. DO NOT USE for new features. Will be dropped in future migration after application fully migrated to `generation_requests` + `generation_assets`.

### Active Enum Types
- `friendship_status` = `pending | accepted | blocked`
- `generation_request_status` = `queued | processing | failed | completed`
- `photo_status` = `active | purged`
- `asset_visibility` = `private | shared`
- `participant_role` = `owner | friend`

### Dropped Tables (Migrated)
- ~~`source_photos`~~ → migrated to `profile_photos` → renamed to `selfies` (TASK-015)
- ~~`profile_photos`~~ → renamed to `selfies` (TASK-015 for semantic clarity)
- ~~`friendships`~~ → migrated to `friend_edges`
- ~~`image_participants`~~ → migrated to `generation_participants`
- ~~`likes`~~ → deprecated (social feed feature removed)
- ~~`comments`~~ → deprecated (social feed feature removed)
- ~~`activities`~~ → replaced by `themes` table (TASK-015)

### Dropped Enum Types
- ~~`generation_type`~~ → replaced by `scene_snapshot` JSONB metadata

### Keep vs. Retire Assessment
| Table / Type | Action | Rationale |
| --- | --- | --- |
| `profiles` | **Keep** (add RLS + audit columns) | Core identity store tied to Clerk users and Supabase auth. |
| `source_photos` | **Keep → rename `selfies`** (via `profile_photos`) | Renamed for semantic clarity - these are ephemeral selfies for generation, not profile pictures. Enforce single primary + expiry. |
| `friendships` | **Keep → rename `friend_edges`** | Align with mutual-friends plan; add mirror record enforcement & RLS. |
| `activities` | **Retire → replace with `themes`** | Seasonal/holiday generation themes with availability windows. Better structure than static prompt catalog. |
| `generated_images` | **Refactor** | Split generation request vs. artifacts, add job status, scene metadata normalization. |
| `image_participants` | **Keep → rename `generation_participants`** | Required for multi-person compositions. |
| `likes`, `comments` | **Drop** | Feed/engagement features being removed per roadmap. |
| Enums | **Update** | Replace `generation_type` with explicit `generation_method` values; add enums for request state & model variants. |

### Proposed Target Schema (MVP) - UPDATED TASK-015
| Table | Key Columns | Notes |
| --- | --- | --- |
| `profiles` | `id PK`, `clerk_user_id UNIQUE`, `username`, `display_name`, `avatar_url`, `metadata JSONB`, timestamps | Add `last_seen_at`, enable RLS (owner can read/update self). |
| `selfies` | `id PK`, `profile_id FK`, `storage_path`, `status ENUM('active','purged')`, `captured_at`, `expires_at` | Renamed from `profile_photos`. Each generation has one selfie linked via `generation_requests.creator_selfie_id`. Kept for debugging/audit, purged after expiry for privacy. |
| `themes` | `id PK`, `name`, `slug UNIQUE`, `prompt_template`, `description`, `image_url`, `available_from DATE`, `available_until DATE`, `is_active` | Seasonal/holiday generation themes. Replaces `activities` table. |
| `friend_edges` | `id PK`, `owner_id`, `friend_id`, `status ENUM('pending','accepted','blocked')`, `accepted_at` | Store a single directed edge; create materialized mutual view or enforce reciprocity via trigger. |
| `generation_requests` | `id PK`, `creator_id`, `primary_photo_id`, `theme_id` (nullable), `prompt_template_id` (nullable), `custom_prompt`, `model_variant_id`, `status ENUM('queued','processing','failed','completed')`, `failure_reason`, `requested_at`, `completed_at` | Represents the async job; each request can yield multiple assets. Now includes optional `theme_id` for seasonal generation. |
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

---

## Migration History

### TASK-011: Database Schema Migration to Normalized Model (2025-10-25)

**Completed**: Full migration from legacy monolithic schema to normalized async-ready structure.

#### Migrations Applied
1. **20251025_create_new_normalized_tables** - Created new tables with proper schema:
   - `model_variants` - AI model version tracking
   - `profile_photos` - Selfie uploads with lifecycle management
   - `friend_edges` - Directed friendship edges
   - `generation_requests` - Async job tracking
   - `generation_assets` - Output artifacts
   - `generation_participants` - Multi-user composition tracking

2. **20251025_backfill_data_to_normalized_schema** - Zero data loss migration:
   - `source_photos` (35 rows) → `profile_photos` (35 rows)
   - `friendships` (3 rows) → `friend_edges` (6 rows, bidirectional for accepted)
   - `generated_images` (24 rows) → `generation_requests` + `generation_assets` (24 each)
   - `image_participants` (55 rows) → `generation_participants` (55 rows)
   - Created default `model_variants` entry for legacy Nano Banana

3. **20251025_enable_rls_policies_on_normalized_tables** - Security enforcement:
   - Enabled RLS on all new tables
   - Owner-only policies for `profile_photos`, `generation_requests`
   - Creator + participant policies for `generation_assets`, `generation_participants`
   - Directed edge policies for `friend_edges`
   - Read-only for `model_variants`

4. **20251025_drop_deprecated_tables** - Cleanup:
   - Dropped: `likes`, `comments`, `activities` (deprecated social features)
   - Dropped: `source_photos`, `friendships`, `image_participants` (migrated)
   - Dropped: `generation_type` enum (replaced by JSONB)
   - Retained: `generated_images` (backward compatibility, to be dropped later)

#### Data Integrity Validation
All validation checks passed:
- Zero orphaned foreign key records
- All accepted friendships have reciprocal edges
- Row count parity: old tables → new tables
- All RLS policies enforced correctly

#### Rollback Procedure

**WARNING**: Rollback will result in data loss for any new records created after migration. Only execute if absolutely necessary.

```sql
-- Step 1: Restore old tables from backup (if available)
-- Assumes you have pg_dump backups from before migration
-- psql -U postgres -d your_db < backup_before_task_011.sql

-- Step 2: If no backup available, recreate from new tables (LOSSY)
-- This only works if generated_images table is still present

-- Recreate source_photos from profile_photos
CREATE TABLE source_photos AS
SELECT
  id,
  profile_id,
  storage_path,
  '' as url, -- URL must be regenerated
  is_primary,
  captured_at as uploaded_at
FROM profile_photos;

-- Recreate friendships from friend_edges (de-duplicate bidirectional)
CREATE TABLE friendships AS
SELECT DISTINCT ON (LEAST(owner_id, friend_id), GREATEST(owner_id, friend_id))
  gen_random_uuid() as id,
  LEAST(owner_id, friend_id) as user_id,
  GREATEST(owner_id, friend_id) as friend_id,
  status,
  created_at
FROM friend_edges
WHERE status = 'accepted';

-- Recreate image_participants from generation_participants
CREATE TABLE image_participants AS
SELECT
  id,
  request_id as image_id,
  profile_id,
  added_at as created_at
FROM generation_participants;

-- Recreate activities table (static data)
CREATE TABLE activities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  emoji TEXT NOT NULL,
  prompt_template TEXT NOT NULL,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);
-- Manual: repopulate activities from backup or references/

-- Recreate likes and comments (no data to restore, tables were deprecated)
CREATE TABLE likes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  image_id UUID REFERENCES generated_images(id),
  profile_id UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  image_id UUID REFERENCES generated_images(id),
  profile_id UUID REFERENCES profiles(id),
  content TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Step 3: Drop new tables
DROP TABLE IF EXISTS generation_participants CASCADE;
DROP TABLE IF EXISTS generation_assets CASCADE;
DROP TABLE IF EXISTS generation_requests CASCADE;
DROP TABLE IF EXISTS friend_edges CASCADE;
DROP TABLE IF EXISTS profile_photos CASCADE;
DROP TABLE IF EXISTS model_variants CASCADE;

-- Step 4: Drop new enum types
DROP TYPE IF EXISTS generation_request_status CASCADE;
DROP TYPE IF EXISTS photo_status CASCADE;
DROP TYPE IF EXISTS asset_visibility CASCADE;
DROP TYPE IF EXISTS participant_role CASCADE;

-- Step 5: Recreate old enum types
CREATE TYPE generation_type AS ENUM ('manual', 'suggested');

-- Step 6: Disable RLS on restored tables (match legacy state)
ALTER TABLE likes DISABLE ROW LEVEL SECURITY;
ALTER TABLE comments DISABLE ROW LEVEL SECURITY;
ALTER TABLE activities DISABLE ROW LEVEL SECURITY;
-- friendships, source_photos, image_participants had RLS enabled, restore policies from backup
```

#### Post-Migration Application Updates Required
- Update all API endpoints to use `generation_requests` + `generation_assets` instead of `generated_images`
- Update friend queries to use `friend_edges` with bidirectional logic
- Update photo uploads to use `profile_photos` with lifecycle management
- Remove references to `activities`, `likes`, `comments` tables
- Update type definitions to match new enum types
- Test all RLS policies with real user sessions

#### Future Migrations
- Drop `generated_images` table after full application migration (TASK-TBD)
- Add indexes for performance optimization (TASK-TBD)
- Create `prompt_templates` table if prompt curation moves from files (TASK-TBD)

---

### TASK-012: Database Cleanup for Production Start (2025-10-25)

**Completed**: Removed all hackathon test data from database to ensure clean production state.

#### Cleanup Operation
Executed single CASCADE truncate command to remove all user-generated test data:
```sql
TRUNCATE profiles CASCADE;
```

This cascaded to all dependent tables, removing:
- 4 profiles
- 35 profile_photos (formerly 35 source_photos)
- 6 friend_edges (3 bidirectional friendships)
- 24 generation_requests
- 24 generation_assets
- 55 generation_participants
- 0 generated_images (legacy table already empty)

**Retained**: `model_variants` table with 1 row (default Nano Banana model configuration)

#### Validation Results
Post-truncation row counts verified:
- `profiles`: 0 rows
- `profile_photos`: 0 rows
- `friend_edges`: 0 rows
- `generation_requests`: 0 rows
- `generation_assets`: 0 rows
- `generation_participants`: 0 rows
- `model_variants`: 1 row (preserved system configuration)

#### Rationale
The existing data was from a hackathon prototype and is not needed for production launch. This cleanup:
- Provides clean slate for API development (TASK-013, TASK-014)
- Ensures no test data contamination in production
- Validates data model integrity after TASK-011 migration
- Confirms CASCADE constraints working correctly

**Note**: This was a one-time cleanup operation, not a recurring database maintenance task. All RLS policies remain enabled and functional.

---

### TASK-015: Rename profile_photos to selfies and add themes table (2025-10-26)

**Completed**: Renamed profile_photos to selfies for semantic clarity and added themes table to replace dropped activities table.

#### Migrations Applied
1. **create_themes_table_and_add_theme_id_to_generation_requests** - Created themes table and linked to generation_requests:
   - Created `themes` table with columns: id, name, slug (unique), prompt_template, description, image_url, available_from, available_until, is_active, timestamps
   - Added `theme_id` column to `generation_requests` (nullable UUID foreign key to themes.id)
   - Created indexes: slug, is_active, availability window
   - Enabled RLS with policies for authenticated read access and service role management
   - Seeded with 3 initial themes: Halloween, Christmas, Fall Activities

2. **rename_profile_photos_table_to_selfies** - Renamed table and updated references:
   - Renamed `profile_photos` table to `selfies`
   - Updated table comment to reflect new semantic meaning
   - Renamed primary key index: `profile_photos_pkey` → `selfies_pkey`
   - Renamed foreign key constraint: `profile_photos_profile_id_fkey` → `selfies_profile_id_fkey`
   - Updated RLS policies to use "selfies" naming
   - Updated foreign key in `generation_requests.primary_photo_id` to reference `selfies.id`

3. **rename_storage_bucket_to_selfies_with_objects** - Migrated storage bucket:
   - Created new `selfies` bucket with same configuration as `source-photos`
   - Migrated 34 objects from `source-photos` to `selfies` bucket
   - Deleted old `source-photos` bucket
   - Created new RLS policies for `selfies` bucket on storage.objects

#### Data Integrity Validation
All validation checks passed:
- Themes table has 3 seeded rows (Halloween, Christmas, Fall Activities)
- Selfies table exists with correct schema (renamed from profile_photos)
- Storage bucket renamed: source-photos → selfies (34 objects migrated)
- All foreign key references updated
- RLS policies active on all tables

#### Code Updates
TypeScript types and code references updated:
- `packages/types/src/database.types.ts` - Regenerated with new schema
- `packages/core/src/storage/types.ts` - Updated StorageBucket enum and URL_EXPIRY constants
- `packages/core/src/storage/StorageService.ts` - Updated bucket references and comments
- `packages/core/src/storage/purge-expired-photos.ts` - Updated table and bucket references
- `packages/core/src/storage/bucket-setup.sql` - Updated documentation and policies
- `packages/core/src/supabase/utils.ts` - Renamed getPrimarySourcePhoto → getPrimarySelfie
- `packages/core/tests/storage/StorageService.test.ts` - Updated all test cases

#### Rationale
**Why rename profile_photos to selfies:**
- Current name is misleading - these are ephemeral source photos for generation, not permanent profile pictures
- "Selfies" better communicates their temporary, generation-specific nature
- Aligns terminology with user-facing language (users take selfies, not "profile photos")

**Why add themes table:**
- Replaces dropped `activities` table with better structure
- Enables seasonal/holiday generation workflows (Halloween, Christmas, etc.)
- Supports availability windows (available_from, available_until) for automatic theme activation
- Provides foundation for Phase 2 generation API endpoints and Phase 3 theme selection UI

#### Future Work
- Update apps/web code to use new table/bucket names when API integration begins
- Add more themes as product features expand
- Consider theme categories or tags for better organization
