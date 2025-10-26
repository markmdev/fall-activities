# Review for TASK-014: Implement Supabase Storage Service with Signed URLs

## Summary
**CHANGES REQUESTED** - Implementation is 95% complete with excellent code quality, comprehensive testing, and strong security foundations. One database schema issue requires attention before merge.

## Code Quality

### Strengths
- **Excellent architecture**: Dependency injection pattern for StorageService enables easy testing and flexible configuration
- **Type safety**: Comprehensive TypeScript types with Zod schema validation for runtime safety
- **Error handling**: Custom StorageError class with typed error codes provides clear error semantics
- **Browser/Server compatibility**: Graceful degradation using globalThis checks for DOM APIs
- **Clean separation**: Validation logic properly separated from service logic
- **Comprehensive documentation**: README provides clear setup instructions and usage examples
- **Test coverage**: 44 unit tests with mocked Supabase client, 100% pass rate

### Issues Found

#### CRITICAL: Database Schema Mismatch
**Location**: `/packages/core/src/storage/purge-expired-photos.ts:58`

**Issue**: Code references `purged_at` column that doesn't exist in current schema:
```typescript
.update({ status: 'purged', purged_at: new Date().toISOString() })
```

**Evidence**: Data model documentation (docs/data-model.md) defines profile_photos table with columns: `id`, `profile_id`, `storage_path`, `status`, `captured_at`, `expires_at`, `is_primary`. No `purged_at` column exists.

**Impact**: This will cause runtime errors when purge job executes. Database will reject the update statement with "column purged_at does not exist" error.

**Required Fix**: Either:
1. Add migration to create `purged_at TIMESTAMP` column to `profile_photos` table
2. Remove `purged_at` from the update statement (simpler - status change is sufficient)

**Recommendation**: Option 2 is simpler and sufficient. The `status='purged'` field already tracks purge state. If timestamp is needed later, add it in a future migration.

#### Minor: Redundant File Assignment
**Location**: `/packages/core/src/storage/StorageService.ts:34`

**Issue**:
```typescript
const fileBody = options.file instanceof File ? options.file : options.file;
```

This is a no-op (both branches return the same value).

**Impact**: No functional impact, just unnecessary code.

**Recommendation**: Simplify to `const fileBody = options.file;`

## Validation Results

### Automated Tests
- **pnpm install**: ✅ Passed - 646 packages installed successfully
- **pnpm --filter @fall-activities/core lint**: ✅ Passed - Zero errors (warnings about React config are expected for non-React package)
- **pnpm --filter @fall-activities/core test**: ✅ Passed - 44/44 tests passing (22 validation tests, 22 StorageService tests)
- **pnpm --filter @fall-activities/core build**: ✅ Passed - TypeScript compilation clean with --noEmit

### Manual Testing
**Not yet performed** - Requires actual Supabase instance with buckets created. Executor correctly noted this in follow-up items.

## Requirements Compliance

- **R1: Create Supabase Storage buckets with proper policies**: ✅ Fully implemented
  - bucket-setup.sql provides complete RLS policy definitions
  - Policies enforce authentication for all operations (INSERT, SELECT, DELETE)
  - Users can only access files in their own folder (path-based isolation)
  - Generated images bucket allows friend access via JOIN with friends table
  - Both buckets configured as private (not public)

- **R2: Implement storage service with required methods**: ✅ Fully implemented
  - upload() - Validates and uploads files
  - getSignedUrl() - Generates signed URLs with configurable expiry
  - delete() - Removes single or multiple files
  - listFiles() - Lists files with pagination and sorting
  - purgeExpiredPhotos() - Batch deletion for expired photos

- **R3: Add image validation**: ✅ Fully implemented
  - Type validation: JPEG, PNG, WebP only (validateImageType)
  - Size validation: 10MB maximum (validateImageSize)
  - Dimension validation: 4096x4096px maximum (validateImageDimensions)
  - Combined validation: validateImage() orchestrates all checks
  - Browser-specific: getImageDimensions() for automatic dimension detection

- **R4: Generate signed URLs with configurable expiry**: ✅ Fully implemented
  - Default expiry logic: 7 days for profile-photos, 1 hour for generated-images
  - Custom expiry: expiresIn parameter allows override
  - Returns: { signedUrl, path, expiresAt } with calculated timestamp
  - Tests verify correct expiry calculation

- **R5: Implement automatic purge logic**: ⚠️ Partially complete - Schema issue blocks production use
  - purgeExpiredPhotos() queries expired photos using status='active' AND expires_at < NOW()
  - Deletes files from storage
  - Updates database records to status='purged'
  - scheduledPurgeHandler() provides Edge Function integration
  - **Issue**: References non-existent purged_at column (see Critical Issues section)

- **R6: Add unit tests with mocked Supabase client**: ✅ Fully implemented
  - 44 total tests across 2 test files
  - Mock Supabase client using vitest.mock()
  - Comprehensive coverage: validation, upload, signed URLs, delete, list, purge
  - Edge cases and error scenarios well-tested

- **R7: Document storage service usage**: ✅ Fully implemented
  - Comprehensive README.md with setup instructions, usage examples, error handling
  - Bucket policies explained
  - Purge job deployment guide
  - Storage path conventions documented

## Security Review

- **Authentication**: ✅ No issues
  - Bucket policies require authentication for all operations
  - RLS policies enforce user-owned file access
  - Friend access validates accepted friendship status

- **Data Handling**: ✅ Secure
  - Signed URLs properly implement time-limited access (7 days photos, 1 hour images)
  - File validation enforces type, size, dimension limits before upload
  - Input sanitization uses typed interfaces and Zod schemas

- **Secrets Management**: ✅ Proper
  - No hardcoded secrets found
  - Environment variables documented in README
  - Service role key usage documented (ensure server-side only)

- **Input Validation**: ✅ Adequate
  - Type checking prevents invalid file types
  - Size limits prevent abuse
  - Dimension limits prevent resource exhaustion
  - **Note**: Validation relies on MIME type from client - consider magic number validation for production

### Security Assessment
**STRONG** - Well-designed security model with proper authentication, authorization, and time-limited access. The signed URL pattern correctly prevents unauthorized access while enabling controlled sharing.

**Vulnerabilities Reviewed**:
- Path Traversal: ✅ Mitigated by Supabase Storage SDK
- File Type Spoofing: ⚠️ MIME-based validation (consider magic number check)
- SQL Injection: ✅ Uses Supabase client with parameterized queries
- XSS: N/A (storage service, not rendering)
- SSRF: N/A (no URL fetching)

## Documentation Quality

- **Code Comments**: ✅ Adequate - Clear JSDoc comments on public methods
- **notes.md**: ✅ Comprehensive - Detailed implementation decisions and obstacles documented
- **External Docs**: ✅ Updated - README.md provides complete usage guide
- **API Docs**: ✅ Complete - README includes API reference for all methods

## Performance Analysis

- **Bundle Size Impact**: ~15-20KB gzipped (minimal impact)
  - Production code: ~650 lines
  - Dependencies: @supabase/storage-js, @supabase/supabase-js (already in monorepo), zod
  - Tree-shaking friendly with named exports

- **Test Performance**: 267ms total (excellent)
  - 44 tests in 2 files
  - All tests complete in under 25ms

- **Build Time**: Fast - TypeScript compilation completes cleanly

- **Runtime Performance**: Efficient design
  - Upload: Single validation pass before upload
  - Signed URLs: Simple string-based bucket detection (O(1))
  - List: Supports pagination to prevent large result sets
  - Purge: Batch deletion in single storage operation

## Recommendations

### Required Changes (Must fix before merge)
1. **FIX: Remove purged_at column reference** in purge-expired-photos.ts:58
   - Change: `.update({ status: 'purged', purged_at: new Date().toISOString() })`
   - To: `.update({ status: 'purged' })`
   - Alternative: Add migration to create purged_at column if timestamp tracking required

### Suggested Improvements (Optional but recommended)
1. **Simplify file assignment** in StorageService.ts:34 (remove no-op ternary)
2. **Add magic number validation** for file type verification (mitigate MIME type spoofing)
3. **Document service role key security** - emphasize server-side only usage in README
4. **Add retry logic** for transient storage failures (future enhancement)

### Follow-up Tasks (Future work)
1. **Manual Testing**: Create Supabase buckets and test actual file operations
2. **Deploy Purge Job**: Deploy as Edge Function with cron schedule
3. **Integration Testing**: Wire StorageService into API endpoints (TASK-016+)
4. **Migration Planning**: Coordinate with TASK-013 to merge packages/core additions
5. **Schema Migration**: Add purged_at column if timestamp tracking desired

## Verdict

**CHANGES REQUESTED**

Implementation demonstrates excellent code quality, comprehensive testing, and strong security foundations. The storage service is well-architected with proper dependency injection, type safety, and error handling. Security measures (RLS policies, signed URLs, authentication requirements) are correctly implemented.

However, **one critical database schema issue must be resolved** before production deployment: the purge logic references a non-existent `purged_at` column that will cause runtime errors.

### Approval Conditions
- ✅ Remove or fix purged_at column reference
- ✅ Verify fix with updated tests
- ✅ Re-run validation commands

### Strengths to Commend
- Comprehensive 44-test suite with 100% pass rate
- Excellent security model with RLS policies and signed URLs
- Clear documentation with practical examples
- Thoughtful browser/server compatibility
- Clean code architecture with proper separation of concerns

---

**Reviewed by**: Reviewer Agent
**Date**: 2025-10-25
**PR**: https://github.com/markmdev/fall-activities/pull/29
