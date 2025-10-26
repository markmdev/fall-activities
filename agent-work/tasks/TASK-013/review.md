# Review for TASK-013: Create packages/core with Model Provider Interface

## Summary
**CHANGES REQUESTED** - Critical schema mismatches found. The implementation contains multiple references to dropped database tables that will cause runtime failures in production.

## Code Quality

### Strengths
- Clean interface design for ImageGenerationProvider
- Well-structured package organization following monorepo conventions
- Comprehensive README documentation with clear usage examples
- Strong TypeScript typing and Zod validation for job payloads
- Good separation of concerns (providers, supabase, jobs)
- Proper error handling and logging throughout
- 36 passing tests demonstrating basic functionality

### Critical Issues Found

#### 1. **BLOCKING: getActivity() queries dropped table** (packages/core/src/supabase/utils.ts:64-80)
```typescript
export async function getActivity(
  client: TypedSupabaseClient,
  activityId: string
): Promise<Tables<'activities'> | null> {
  const { data, error } = await client
    .from('activities')  // ❌ TABLE DROPPED IN TASK-011
    .select('*')
    .eq('id', activityId)
    .single()
```

**Impact**:
- Used by NanoBananaProvider.ts line 69
- Will throw runtime error when generateSingle() is called
- Breaks entire image generation workflow

**Root Cause**: The `activities` table was dropped in TASK-011 migration (see data-model.md lines 26, 36). The prompt catalog moved to configuration files per architecture plan.

#### 2. **BLOCKING: getPrimarySourcePhoto() queries wrong table** (packages/core/src/supabase/utils.ts:88-105)
```typescript
export async function getPrimarySourcePhoto(
  client: TypedSupabaseClient,
  userId: string
): Promise<string | null> {
  const { data, error } = await client
    .from('source_photos')  // ❌ MIGRATED TO profile_photos IN TASK-011
    .select('url')           // ❌ WRONG COLUMN (now storage_path)
    .eq('profile_id', userId)
    .eq('is_primary', true)
    .single()

  return data?.url || null  // ❌ url field no longer exists
}
```

**Impact**:
- Used by NanoBananaProvider.ts line 81-84
- Will fail to fetch user's primary photo
- Breaks photo compositing workflow

**Root Cause**: TASK-011 renamed `source_photos` → `profile_photos` and changed schema:
- Column `url` → `storage_path` (signed URLs generated on-demand)
- Status tracking added via `photo_status` enum
- Lifecycle management via `expires_at` column

#### 3. **BLOCKING: createGenerationRequest() uses legacy table** (packages/core/src/supabase/utils.ts:115-143)
```typescript
export async function createGenerationRequest(
  client: TypedSupabaseClient,
  params: { ... }
): Promise<Tables<'generated_images'> | null> {  // ❌ Legacy table
  const { data, error } = await client
    .from('generated_images')  // ❌ Should use generation_requests
    .insert({
      creator_id: params.creatorId,
      activity_id: params.activityId,  // ❌ activities table dropped
      image_url: '',  // ❌ Should use generation_assets
      prompt: '',
      generation_type: 'manual',  // ❌ Enum dropped in TASK-011
      is_public: true,
    })
```

**Impact**:
- Used by both generateSingle() and generateComposite() methods
- Uses deprecated `generated_images` table (retained for backward compatibility but NOT for new features)
- References dropped `activities` table via foreign key
- Uses dropped `generation_type` enum

**Root Cause**: Per data-model.md lines 11, 44-49, the normalized schema splits generation into:
- `generation_requests` - async job tracking (status: queued/processing/failed/completed)
- `generation_assets` - output artifacts with storage paths
- Uses `generation_request_status` enum, not `generation_type`

#### 4. **BLOCKING: linkImageParticipants() references migrated table** (packages/core/src/supabase/utils.ts:190-214)
```typescript
export async function linkImageParticipants(
  client: TypedSupabaseClient,
  imageId: string,
  participantIds: string[]
): Promise<boolean> {
  const { error } = await client
    .from('image_participants')  // ❌ MIGRATED TO generation_participants
    .insert(participantRecords)
```

**Impact**:
- Used by both generation methods
- Will fail to link participants to generated images

**Root Cause**: TASK-011 renamed `image_participants` → `generation_participants` with enhanced role tracking (owner vs friend).

#### 5. **CRITICAL: Outdated database types** (packages/types/src/database.types.ts)

The `@fall-activities/types` package was NOT updated after TASK-011 migration:
- Still contains `activities` table definition (line 17)
- Still contains `source_photos` table definition (line 293)
- Still contains `friendships` (not `friend_edges`)
- Still contains `image_participants` (not `generation_participants`)
- Missing new tables: `profile_photos`, `friend_edges`, `generation_requests`, `generation_assets`, `model_variants`
- Still contains dropped enums: `generation_type`
- Missing new enums: `generation_request_status`, `photo_status`, `asset_visibility`, `participant_role`

**Last Updated**: Commit fc47eb8 (TASK-004), before TASK-011 migration

**Why Tests Passed**: All tests use mocked Supabase clients (see tests/supabase.test.ts, tests/provider.test.ts). No integration tests against real schema exist.

### Code Structure Issues

#### 6. Missing Storage Service Integration
The implementation directly queries `url` column from source_photos, but post-TASK-011:
- Photos stored via `storage_path` column
- URLs must be generated on-demand via Supabase Storage signed URL API
- TASK-014 (currently in PR #29) implements this storage service
- packages/core should depend on @fall-activities/storage service

#### 7. Activity Prompt Resolution Not Implemented
Since `activities` table was dropped:
- Prompts now live in configuration files or `references/` directory
- Need prompt template resolution service
- Should load from static config or future `prompt_templates` table (per data-model.md line 53)

## Validation Results

### Automated Tests
- **pnpm lint**: ✅ Passed (warnings about React config, non-blocking)
- **pnpm test**: ✅ Passed (36/36 tests)
  - ❌ **BUT**: All tests use mocks, no schema validation
  - ❌ Tests don't catch table/column mismatches
  - ❌ No integration tests against real Supabase instance
- **pnpm build**: ✅ Passed (TypeScript compilation succeeds)
  - ❌ **BUT**: TypeScript uses outdated types from @fall-activities/types
  - ❌ Type safety is illusory - types don't match production schema

### Manual Testing
- ❌ **NOT PERFORMED**: No evidence of testing against real Supabase database
- ❌ **WILL FAIL**: Any attempt to call generateSingle() or generateComposite() will fail with:
  1. "relation 'activities' does not exist" error
  2. "relation 'source_photos' does not exist" error
  3. "enum 'generation_type' does not exist" error

## Requirements Compliance

### R1: Create packages/core package structure
✅ **FULLY IMPLEMENTED**
- package.json with correct dependencies
- tsconfig.json with strict mode
- Clean exports through src/index.ts
- Proper monorepo integration

### R2: Implement ImageGenerationProvider interface
✅ **FULLY IMPLEMENTED**
- Interface correctly defines generateSingle, generateComposite, getStatus
- Well-documented with JSDoc
- Extensible for future providers

### R3: Create NanoBananaProvider adapter
⚠️ **PARTIALLY IMPLEMENTED** - Critical bugs prevent functionality
- ❌ Queries dropped `activities` table (line 69)
- ❌ Queries wrong `source_photos` table with wrong columns (line 81-84)
- ❌ Creates records in legacy `generated_images` table (lines 170, 299)
- ❌ Links participants via wrong `image_participants` table (lines 188, 317)
- ✅ Google GenAI integration looks correct
- ✅ Error handling implemented
- ✅ Job status tracking works

### R4: Add Supabase client wrapper utilities
❌ **INCOMPATIBLE WITH CURRENT SCHEMA**
- ✅ Client creation works (createServiceClient, createAnonClient)
- ✅ getProfile() and getProfiles() work (profiles table unchanged)
- ❌ getActivity() broken (table dropped)
- ❌ getPrimarySourcePhoto() broken (table/column mismatch)
- ❌ createGenerationRequest() broken (legacy table + dropped enum)
- ❌ updateGeneratedImage() broken (should use generation_assets)
- ❌ linkImageParticipants() broken (table renamed)
- ❌ Missing utilities for new tables: generation_requests, generation_assets, profile_photos

### R5: Define background job contracts
✅ **FULLY IMPLEMENTED**
- Zod schemas for runtime validation
- TypeScript types for compile-time safety
- JobStatus enum correctly defined
- QueueJobSchema complete

### R6: Add unit tests
⚠️ **INSUFFICIENT COVERAGE**
- ✅ 36 tests passing
- ❌ All tests use mocks, no real schema validation
- ❌ No integration tests
- ❌ Tests don't verify table/column names match reality
- ❌ Need tests that fail when schema mismatches exist

### R7: Document package usage
✅ **EXCELLENT DOCUMENTATION**
- Comprehensive README with examples
- Usage patterns clearly explained
- Environment variables documented
- JSDoc comments on all public APIs

## Security Review

### Authentication
✅ **NO ISSUES**
- Proper service role vs anon key separation
- RLS bypass correctly documented for service client
- No credential leakage

### Data Handling
⚠️ **CONCERNS**
- Using wrong tables means RLS policies won't work as intended
- `generated_images` table may have different RLS policies than `generation_requests`
- Potential unauthorized access if legacy table has looser policies

### Secrets Management
✅ **PROPER**
- API keys loaded from environment variables
- No hardcoded secrets
- Clear error messages when missing

## Process Issues

### No Pull Request Created
❌ **CRITICAL PROCESS VIOLATION**
- Work committed directly to main branch (commit ee04a5c)
- No PR for code review
- Branch exists: `task-013-create-packages-core-with-model-provider-interface`
- Should have created PR from feature branch to main

### Dependency on Incomplete Work
The implementation depends on work that hasn't been completed:
- **TASK-011**: Database types not updated after migration
- **TASK-014**: Storage service needed for signed URLs (currently in PR #29)

## Recommendations

### Required Changes (BLOCKING)

#### 1. Update @fall-activities/types package
```bash
# Generate fresh types from production schema
pnpm supabase gen types typescript --linked > packages/types/src/database.types.ts
```

Ensure new types include:
- `profile_photos` (not `source_photos`)
- `friend_edges` (not `friendships`)
- `generation_requests` (separate from `generated_images`)
- `generation_assets`
- `generation_participants` (not `image_participants`)
- `model_variants`
- Enums: `generation_request_status`, `photo_status`, `asset_visibility`, `participant_role`

#### 2. Fix getActivity() - Remove or Replace
**Option A**: Remove function entirely
- Activities moved to config files per architecture plan
- Load prompt templates from static config

**Option B**: Replace with prompt template service
- Create `getPromptTemplate(templateId)` function
- Load from `references/` directory or config
- If future migration adds `prompt_templates` table, update then

**Recommended**: Option A (remove), add TODO for future prompt service

#### 3. Fix getPrimarySourcePhoto()
```typescript
export async function getPrimarySourcePhoto(
  client: TypedSupabaseClient,
  userId: string
): Promise<string | null> {
  const { data, error } = await client
    .from('profile_photos')  // ✅ Correct table
    .select('storage_path')  // ✅ Correct column
    .eq('profile_id', userId)
    .eq('is_primary', true)
    .eq('status', 'active')  // ✅ Check status
    .single()

  if (error || !data) {
    console.error('[Supabase] Failed to fetch primary photo:', error)
    return null
  }

  // Generate signed URL from storage_path
  // TODO: Use @fall-activities/storage service once TASK-014 merges
  const { data: urlData } = client.storage
    .from('profile-photos')  // Verify bucket name
    .createSignedUrl(data.storage_path, 3600)  // 1 hour expiry

  return urlData?.signedUrl || null
}
```

#### 4. Fix createGenerationRequest()
Split into two functions matching new schema:

```typescript
/**
 * Create a generation request (async job tracking)
 */
export async function createGenerationRequest(
  client: TypedSupabaseClient,
  params: {
    creatorId: string
    primaryPhotoId: string
    customPrompt?: string
    modelVariantId?: string
  }
): Promise<Tables<'generation_requests'> | null> {
  const { data, error } = await client
    .from('generation_requests')
    .insert({
      creator_id: params.creatorId,
      primary_photo_id: params.primaryPhotoId,
      custom_prompt: params.customPrompt || null,
      model_variant_id: params.modelVariantId || null,
      status: 'queued',
      requested_at: new Date().toISOString(),
    })
    .select()
    .single()

  if (error) {
    console.error('[Supabase] Failed to create generation request:', error)
    return null
  }

  return data
}

/**
 * Create a generation asset (output artifact)
 */
export async function createGenerationAsset(
  client: TypedSupabaseClient,
  params: {
    requestId: string
    storagePath: string
    publicUrl: string
    sceneSnapshot?: Record<string, unknown>
    visibility?: 'private' | 'shared'
  }
): Promise<Tables<'generation_assets'> | null> {
  const { data, error } = await client
    .from('generation_assets')
    .insert({
      request_id: params.requestId,
      storage_path: params.storagePath,
      public_url: params.publicUrl,
      scene_snapshot: params.sceneSnapshot || null,
      visibility: params.visibility || 'private',
    })
    .select()
    .single()

  if (error) {
    console.error('[Supabase] Failed to create generation asset:', error)
    return null
  }

  return data
}
```

#### 5. Fix updateGeneratedImage()
Replace with:

```typescript
/**
 * Update generation request status
 */
export async function updateGenerationRequestStatus(
  client: TypedSupabaseClient,
  requestId: string,
  status: 'queued' | 'processing' | 'failed' | 'completed',
  failureReason?: string
): Promise<Tables<'generation_requests'> | null> {
  const updates: Partial<Tables<'generation_requests'>> = {
    status,
  }

  if (status === 'completed' || status === 'failed') {
    updates.completed_at = new Date().toISOString()
  }

  if (failureReason) {
    updates.failure_reason = failureReason
  }

  const { data, error } = await client
    .from('generation_requests')
    .update(updates)
    .eq('id', requestId)
    .select()
    .single()

  if (error) {
    console.error('[Supabase] Failed to update generation request:', error)
    return null
  }

  return data
}
```

#### 6. Fix linkImageParticipants()
```typescript
export async function linkGenerationParticipants(
  client: TypedSupabaseClient,
  requestId: string,  // Changed from imageId
  participantIds: string[],
  ownerId: string  // Need to distinguish owner from friends
): Promise<boolean> {
  if (participantIds.length === 0) {
    return true
  }

  const participantRecords = participantIds.map((profileId) => ({
    request_id: requestId,  // Changed from image_id
    profile_id: profileId,
    role: profileId === ownerId ? 'owner' : 'friend',  // Set role
  }))

  const { error } = await client
    .from('generation_participants')  // Changed from image_participants
    .insert(participantRecords)

  if (error) {
    console.error('[Supabase] Failed to link participants:', error)
    return false
  }

  return true
}
```

#### 7. Update NanoBananaProvider
Refactor to use new schema:
- Remove getActivity() call, use static prompt or config
- Update getPrimarySourcePhoto() usage for new return type
- Replace single createGenerationRequest() with:
  1. createGenerationRequest() - track job
  2. Upload image to storage (use TASK-014 storage service)
  3. createGenerationAsset() - store output
  4. updateGenerationRequestStatus() - mark completed
- Update linkImageParticipants() → linkGenerationParticipants()

#### 8. Add Integration Tests
Create `tests/integration/schema-validation.test.ts`:
```typescript
import { describe, it, expect } from 'vitest'
import { createServiceClient } from '../src/supabase/client'

describe('Schema Validation (Integration)', () => {
  it('should query profile_photos table successfully', async () => {
    const client = createServiceClient()
    const { error } = await client
      .from('profile_photos')
      .select('id, storage_path, is_primary, status')
      .limit(1)

    expect(error).toBeNull()
  })

  it('should query generation_requests table successfully', async () => {
    const client = createServiceClient()
    const { error } = await client
      .from('generation_requests')
      .select('id, creator_id, status')
      .limit(1)

    expect(error).toBeNull()
  })

  // Add more integration tests for each table
})
```

Run these tests against a real Supabase instance to catch schema mismatches early.

### Suggested Improvements (Non-blocking)

1. **Add retry logic** for Gemini API calls (rate limiting, transient failures)
2. **Implement job persistence** - store jobStore in database rather than memory (Map)
3. **Add telemetry** for generation performance metrics
4. **Implement provider routing** - weighted selection across multiple providers
5. **Add circuit breaker** pattern for provider health monitoring
6. **Generate TypeDoc** documentation for API reference

### Follow-up Tasks

1. **URGENT**: Generate and commit updated database types (TASK-011 follow-up)
2. **BLOCKER**: Integrate storage service from TASK-014 for signed URLs
3. Create prompt template configuration service
4. Add integration test suite for schema validation
5. Implement job persistence (move from in-memory Map to database)
6. Add provider health monitoring and circuit breakers

## Verdict

**CHANGES REQUESTED** - Cannot approve for merge due to critical schema compatibility issues.

### Blocking Issues
1. Queries dropped `activities` table (runtime failure)
2. Queries wrong `source_photos` table with wrong schema (runtime failure)
3. Uses deprecated `generated_images` table instead of normalized schema
4. Uses dropped `generation_type` enum (database error)
5. References wrong `image_participants` table
6. Outdated type definitions don't match production schema
7. No pull request created (process violation)

### Impact Assessment
- **Severity**: CRITICAL - All image generation functionality will fail in production
- **Scope**: Affects entire ImageGenerationProvider interface and all consumers
- **Data Risk**: Could create orphaned records in legacy tables
- **Security Risk**: RLS policies may not apply correctly to legacy tables

### Recommendations
1. **Immediate**: Update @fall-activities/types from production schema
2. **Immediate**: Refactor all Supabase utils to use post-TASK-011 schema
3. **Immediate**: Update NanoBananaProvider to use corrected utilities
4. **Immediate**: Add integration tests for schema validation
5. **Process**: Create PR from feature branch for proper review
6. **Dependency**: Coordinate with TASK-014 for storage service integration

### Approval Criteria
Before this can be approved:
- [ ] All table references updated to post-TASK-011 schema
- [ ] All column references match current schema
- [ ] Database types package updated with fresh generation
- [ ] Integration tests pass against real Supabase instance
- [ ] NanoBananaProvider successfully generates test image
- [ ] PR created with all changes for formal review
- [ ] TASK-014 merged or coordination plan established

## Review Process Compliance

- [x] Confirmed branch exists: `task-013-create-packages-core-with-model-provider-interface`
- [x] Reviewed task brief (TASK-013.yaml)
- [x] Inspected code changes (commit ee04a5c)
- [x] Ran automated checks (lint ✅, test ✅, build ✅)
- [x] Validated security-sensitive code (auth ✅, storage ⚠️)
- [x] Checked documentation (README excellent)
- [ ] Task YAML status needs updating (requirements still marked 'todo')
- [ ] Notes.md is empty template, needs completion
- [x] Recorded findings in review.md (this document)
- [ ] Cannot comment on PR (no PR exists)

---

**Reviewed by**: Reviewer Agent
**Date**: 2025-10-26
**Task**: TASK-013
**Commit**: ee04a5c
**Recommendation**: CHANGES REQUESTED
**Priority**: CRITICAL - Blocking for production deployment
