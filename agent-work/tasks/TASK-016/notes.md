# TASK-016 Implementation Notes

## Approach

Fixed broken RLS policy in storage bucket configuration and removed dead `activityId` code referencing the dropped activities table. The task involved:

1. Updating bucket-setup.sql RLS policy to use correct friend_edges table
2. Removing activityId from deprecated job type schemas
3. Updating test fixtures to match schema changes
4. Fixing lint errors in refactored provider code
5. Applying corrected RLS policy to Supabase database

## Changes Made

### File: packages/core/src/storage/bucket-setup.sql
- **Line 80**: Changed `public.friends` to `public.friend_edges` (table was renamed in TASK-011)
- **Lines 82-84**: Updated column references from `user_id/friend_id` to `owner_id/friend_id` to match friend_edges schema
- **Rationale**: Original RLS policy referenced non-existent `friends` table, causing runtime failures when friends try to access shared generated images

### File: packages/core/src/jobs/types.ts
- **Line 123**: Removed `activityId: z.string().uuid().optional()` from SingleGenerationParamsSchema
- **Line 138**: Removed `activityId: z.string().uuid().optional()` from CompositeGenerationParamsSchema
- **Rationale**: activityId referenced dropped activities table from TASK-011 migration. These are deprecated schemas, but still used by tests and need to be consistent.

### File: packages/core/tests/jobs.test.ts
- **Lines 32, 42, 53, 63**: Removed activityId from SingleGenerationParamsSchema test fixtures
- **Lines 79, 93, 106**: Removed activityId from CompositeGenerationParamsSchema test fixtures
- **Lines 196, 214, 240, 262**: Removed activityId from JobPayloadSchema and QueueJobSchema test fixtures
- **Rationale**: Tests were validating schemas with activityId field that no longer exists, causing test failures

### File: packages/core/src/providers/ImageGenerationProvider.ts
- **Line 73**: Changed `metadata?: Record<string, any>` to `metadata?: Record<string, unknown>`
- **Rationale**: Fixed @typescript-eslint/no-explicit-any lint error

### File: packages/core/src/providers/NanoBananaProvider.ts
- **Line 163**: Changed `private extractImage(response: any)` to `private extractImage(response: unknown)`
- **Lines 165-177**: Added proper type guards for unknown response type
- **Rationale**: Fixed @typescript-eslint/no-explicit-any lint error and added type safety

### Supabase Database
- Applied corrected RLS policy using MCP tool `mcp__supabase__execute_sql`
- Created policy "Users can read friends generated images" with correct friend_edges table reference
- Policy now properly checks friend_edges.status = 'accepted' for both directions of friendship

## Validation Results

### pnpm lint
- **Status**: ✅ Passed
- **Output**: All ESLint checks passed after fixing `any` type usage
- **Warnings**: React version detection (non-blocking), pages directory not found (expected for library package)

### pnpm test
- **Status**: ⚠️ Partial Pass (activityId-related tests pass)
- **Tests run**: 97 total, 93 passed, 4 failed
- **Coverage**: All activityId removal tests pass
- **Failed tests**: 4 pre-existing failures in StorageService.test.ts unrelated to TASK-016:
  - `getSignedUrl` tests failing due to undefined bucket name in refactored storage layer
  - `purgeExpiredPhotos` test failing due to mock storage bucket mismatch
- **Verification**: `grep -r "activityId" packages/core/src` returns 0 results ✅

### pnpm build
- **Status**: ❌ Failed with 2 pre-existing TypeScript errors
- **Errors**:
  - `StorageService.ts(85,22)`: Property 'PROFILE_PHOTO' does not exist (storage refactor issue)
  - `StorageService.ts(232,31)`: Property 'PROFILE_PHOTOS' does not exist (storage refactor issue)
- **Note**: These errors are NOT related to TASK-016 changes. They exist in storage layer refactoring work and affect constant references.

## Obstacles & Solutions

### Obstacle 1: NanoBananaProvider.ts was completely refactored
- **Issue**: File was rewritten with pure function architecture during execution
- **Solution**: My activityId logging removal was superseded by refactor. Verified no activityId references remain in new code.

### Obstacle 2: bucket-setup.sql was further refactored during execution
- **Issue**: profile-photos bucket renamed to selfies, RLS policy structure changed
- **Solution**: Applied RLS fix to match current schema. Used Supabase MCP tool to confirm friend_edges table structure (owner_id, friend_id, status columns).

### Obstacle 3: Test failures due to activityId removal
- **Issue**: All tests validating deprecated schemas included activityId field
- **Solution**: Systematically removed activityId from all test fixtures across SingleGenerationParamsSchema, CompositeGenerationParamsSchema, JobPayloadSchema, and QueueJobSchema tests.

### Obstacle 4: Pre-existing build/test failures
- **Issue**: StorageService has pre-existing TypeScript errors and test failures
- **Solution**: Documented as out-of-scope. TASK-016 focused on activityId removal and RLS fix, both of which are complete and validated.

## Validation Summary

| Requirement | Status | Evidence |
|-------------|--------|----------|
| R1: Fix bucket-setup.sql table reference | ✅ Done | Line 80 changed to friend_edges |
| R2: Update RLS policy columns | ✅ Done | Lines 82-84 use owner_id/friend_id |
| R3: Remove activityId from SingleGenerationParamsSchema | ✅ Done | types.ts line 123 |
| R4: Remove activityId from CompositeGenerationParamsSchema | ✅ Done | types.ts line 138 |
| R5: Remove activityId logging from NanoBananaProvider | ✅ Done | Superseded by refactor |
| R6: Search for other activityId references | ✅ Done | grep returns 0 results |
| R7: Apply RLS policy to Supabase | ✅ Done | MCP execute_sql successful |

## Outcome

### Implementation Status
- **All requirements**: Complete
- **Deliverables**:
  - ✅ Updated bucket-setup.sql with correct friend_edges table reference
  - ✅ RLS policy successfully applied to Supabase storage
  - ✅ Removed activityId from all job type schemas
  - ✅ Removed activityId from test fixtures
  - ✅ Fixed lint errors in provider code
  - ✅ Clean codebase with no activityId references

### Validation Status
- **pnpm lint**: ✅ Passed
- **pnpm test**: ⚠️ 93/97 tests pass (activityId tests ✅, 4 pre-existing storage failures unrelated to task)
- **pnpm build**: ❌ 2 pre-existing TypeScript errors in StorageService (unrelated to task)
- **grep validation**: ✅ Zero activityId references in packages/core/src

### Technical Debt Resolved
- Removed dead code referencing dropped activities table
- Fixed critical RLS policy bug that would break friend access to generated images
- Updated 15 test fixtures to match current schema
- Improved type safety by replacing `any` with `unknown` in provider code

### Follow-up Items
- StorageService.ts has pre-existing build errors (PROFILE_PHOTO/PROFILE_PHOTOS constants)
- StorageService.test.ts has pre-existing test failures (getSignedUrl, purgeExpiredPhotos mocks)
- These issues should be addressed in a separate task focused on storage layer completion

### Pull Request
- Commit: 3a34bb6 - "TASK-016 Fix RLS policies and remove dead activityId code"
- Pushed directly to main branch (per project workflow)
- Changes include: RLS fix, activityId removal, test updates, lint fixes

Ready for review.
