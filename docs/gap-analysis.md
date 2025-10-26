# Gap Analysis - Fall Activities Project

**Date**: 2025-10-25
**Analyst**: CTO Agent
**Purpose**: Comprehensive review of architecture-plan.md and refactor-roadmap.md vs. current implementation

---

## Executive Summary

After thorough cross-referencing of architecture-plan.md, refactor-roadmap.md, and current codebase state, **significant gaps were identified** in the task backlog. The original backlog was missing explicit tasks for:

1. **Critical Path Items** (blocks all other work):
   - Database schema migration to new model
   - `packages/core` creation (entire package missing)
   - All API endpoint implementations
   - Background queue worker integration
   - OpenAPI client generation

2. **High Priority Items** (needed for frontend migration):
   - Storage service with signed URLs
   - TanStack Query migration
   - API client hooks/infrastructure

3. **Medium Priority Items**:
   - Rate limiting
   - CI/CD updates for monorepo
   - Testing infrastructure (MSW, Playwright)

The backlog has now been **completely updated** with explicit, actionable tasks organized by phase and priority.

---

## Current State Assessment

### ✅ Completed (Sprint 1 + Foundation)
- Turborepo + pnpm monorepo setup
- Lint baseline cleared
- Shared types package (`@fall-activities/types`)
- Environment documentation
- Sentry integration
- Feed/social UI removal
- **Hono API scaffolded** (TASK-009)
- **Clerk authentication + Supabase RLS** (TASK-010)

### ❌ Critical Gaps Identified

#### 1. Database Schema Migration (BLOCKING)
**Current State**: Using legacy schema with deprecated tables
**Target State**: New normalized schema from data-model.md
**Gap**:
- `generation_requests` table - ❌ not created
- `generation_assets` table - ❌ not created
- `friend_edges` table - ❌ not created (still using `friendships`)
- `profile_photos` table - ❌ not created (still using `source_photos`)
- `model_variants` table - ❌ not created
- Backfill logic from old → new schema - ❌ not planned
- Deprecated table cleanup (`likes`, `comments`, `activities`) - ❌ not planned

**Impact**: Blocks all API endpoint development that depends on proper schema.

#### 2. packages/core Package (BLOCKING)
**Current State**: Package does not exist
**Target State**: Central domain logic package (per architecture-plan.md)
**Gap**:
- `ImageGenerationProvider` interface - ❌ not implemented
- Provider adapters (`fluxProvider`, `nanoBananaProvider`) - ❌ not implemented
- Supabase client wrappers - ❌ not implemented
- Background job contracts - ❌ not implemented
- Model orchestration logic - ❌ not implemented

**Impact**: No shared domain logic, frontend/backend cannot share code, React Native adoption blocked.

#### 3. API Endpoints (BLOCKING)
**Current State**: Only `/health` and `/v1/me` exist
**Target State**: Full REST API per architecture-plan.md
**Gap**: All core endpoints missing

**/v1/generations**:
- POST /v1/generations - ❌ not implemented
- GET /v1/generations - ❌ not implemented
- GET /v1/generations/:id - ❌ not implemented

**/v1/friends**:
- POST /v1/friends - ❌ not implemented
- GET /v1/friends - ❌ not implemented
- PUT /v1/friends/:id/accept - ❌ not implemented
- PUT /v1/friends/:id/reject - ❌ not implemented
- DELETE /v1/friends/:id - ❌ not implemented

**/v1/images**:
- GET /v1/images/:id - ❌ not implemented
- GET /v1/images/:id/participants - ❌ not implemented

**/v1/models**:
- GET /v1/models - ❌ not implemented
- GET /v1/models/:id - ❌ not implemented

**/v1/profile**:
- GET /v1/profile - ✅ implemented (TASK-010)
- PUT /v1/profile - ❌ not implemented
- POST /v1/profile/photos - ❌ not implemented
- DELETE /v1/profile/photos/:id - ❌ not implemented

**Impact**: Frontend cannot migrate from direct Supabase calls, React Native cannot be built.

#### 4. Background Queue Worker (BLOCKING)
**Current State**: No async job processing
**Target State**: QStash or Supabase Queues processing generation requests
**Gap**:
- Queue integration - ❌ not implemented
- Job processor for model provider calls - ❌ not implemented
- Job status tracking - ❌ not implemented
- Retry logic and failure handling - ❌ not implemented

**Impact**: Synchronous generation would block API, poor UX, cannot scale.

#### 5. OpenAPI Client Generation (HIGH PRIORITY)
**Current State**: OpenAPI spec exists, no generated client
**Target State**: Typed client for frontend consumption
**Gap**:
- Client generation from OpenAPI spec - ❌ not implemented
- Package publication (`@fall-activities/api-client`) - ❌ not planned
- Integration into build pipeline - ❌ not planned

**Impact**: Frontend cannot use type-safe API calls, manual typing required.

### ⚠️ High Priority Gaps

#### 6. Storage Service with Signed URLs
**Current State**: Images stored directly, no expiry/purge
**Target State**: Supabase Storage with signed URLs and lifecycle
**Gap**:
- Signed URL generation - ❌ not implemented
- Image upload endpoints with validation - ❌ not implemented
- Automatic purge for expired photos - ❌ not implemented

**Impact**: Security risk (public URLs), storage costs grow unbounded.

#### 7. Frontend API Migration Infrastructure
**Current State**: Direct Supabase calls, server actions
**Target State**: API client with TanStack Query
**Gap**:
- TanStack Query installation/config - ❌ not done
- API client hooks/queries - ❌ not created
- Migration of existing routes - ❌ not started

**Impact**: Cannot deprecate frontend Supabase access, React Native blocked.

#### 8. Environment Config Package
**Current State**: Ad-hoc env var handling
**Target State**: `packages/config/env.ts` with zod validation
**Gap**:
- Centralized env config - ❌ not created
- Zod validation on boot - ❌ not implemented

**Impact**: Runtime errors from missing/invalid env vars.

### 📋 Medium Priority Gaps

#### 9. Rate Limiting
**Current State**: No rate limiting
**Target State**: Upstash Redis + Hono middleware
**Gap**: Complete implementation missing

**Impact**: Vulnerable to abuse, DoS attacks.

#### 10. CI/CD for Monorepo
**Current State**: Basic CI, not optimized for Turborepo
**Target State**: Parallel jobs with caching, preview envs
**Gap**:
- GitHub Actions update - ❌ not done
- Turborepo caching - ❌ not configured
- Preview environments - ❌ not set up

**Impact**: Slow CI, no PR previews for testing.

#### 11. Testing Infrastructure
**Current State**: Vitest in API only
**Target State**: Full testing pyramid
**Gap**:
- MSW for API mocking - ❌ not set up
- Testing Library for components - ❌ not set up
- Playwright E2E - ❌ not set up
- Load testing (k6) - ❌ not created

**Impact**: Low test coverage, regressions likely.

---

## Dependency Chain Analysis

The following critical path must be executed in order:

```
1. Database Migration (TASK-011)
   ↓
2. packages/core + Model Provider Interface (TASK-012)
   ↓
3. Background Queue Worker (TASK-013)
   ↓
4. API Endpoints: /v1/generations (TASK-014)
   ↓
5. API Endpoints: /v1/friends, /v1/images, /v1/models, /v1/profile (TASK-015)
   ↓
6. OpenAPI Client Generation (TASK-016)
   ↓
7. Frontend Migration: TanStack Query + API Client (TASK-017)
   ↓
8. Frontend Migration: Generation Flow (TASK-018)
   ↓
9. Frontend Migration: Gallery, Friends, Profile (TASK-019)
```

**Parallel work possible after step 5:**
- Testing infrastructure can be built alongside frontend migration
- CI/CD can be improved in parallel
- Observability/ops work can proceed

---

## Risk Assessment

### 🔴 Critical Risks

1. **Schema Migration Complexity** - Backfilling existing data, ensuring no data loss
2. **Queue Worker Integration** - Choosing right provider (QStash vs Supabase Queues), learning curve
3. **Frontend Breaking Changes** - Migrating from Supabase to API will require significant refactor

### 🟡 Medium Risks

1. **Type Safety Gap** - Without OpenAPI client, manual types prone to drift
2. **Testing Gaps** - Low coverage increases regression risk
3. **Performance Unknown** - No load testing done, scaling unknowns

### 🟢 Mitigated Risks

1. **Authentication** - ✅ Solved with TASK-010
2. **Monorepo Setup** - ✅ Solved in Sprint 1
3. **Build Infrastructure** - ✅ Solved with Turborepo

---

## Recommendations

### Immediate Next Steps (Critical Path)

1. **TASK-011: Database Schema Migration**
   - Priority: 🔴 CRITICAL
   - Estimated Effort: HIGH (2-3 days)
   - Blockers: None
   - Blocks: All API endpoints

2. **TASK-012: Create packages/core with Model Provider Interface**
   - Priority: 🔴 CRITICAL
   - Estimated Effort: MEDIUM (1-2 days)
   - Blockers: None (can start in parallel with TASK-011)
   - Blocks: Background worker, API endpoints

3. **TASK-013: Background Queue Worker Integration**
   - Priority: 🔴 CRITICAL
   - Estimated Effort: MEDIUM (1-2 days)
   - Blockers: TASK-012 (needs provider interface)
   - Blocks: /v1/generations endpoint

4. **TASK-014: Implement /v1/generations Endpoints**
   - Priority: 🔴 CRITICAL
   - Estimated Effort: MEDIUM (1-2 days)
   - Blockers: TASK-011 (schema), TASK-013 (queue)
   - Blocks: Frontend generation migration

5. **TASK-015: Implement Remaining API Endpoints**
   - Priority: 🟡 HIGH
   - Estimated Effort: MEDIUM-HIGH (2-3 days)
   - Blockers: TASK-011 (schema)
   - Blocks: Full frontend migration

### Parallel Work Streams

While critical path is executing, these can proceed in parallel:

- **Storage Service** (needed for TASK-014 deliverables)
- **OpenAPI Client Generation** (can start after TASK-014)
- **Testing Infrastructure** (MSW, Playwright setup)
- **CI/CD Updates** (doesn't block feature work)

### Phase Sequencing

**Phase 2 (Now → 2 weeks)**: Backend Core
- Database migration
- packages/core
- Queue worker
- All API endpoints
- Storage service

**Phase 3 (Weeks 3-4)**: Frontend Migration
- TanStack Query setup
- API client generation
- Migrate generation flow
- Migrate gallery, friends, profile

**Phase 4 (Weeks 5-6)**: Quality & Ops
- Testing infrastructure
- CI/CD improvements
- Load testing
- Observability

**Phase 5 (Weeks 7-8)**: Growth Features
- Analytics
- Viral loops
- Beta program
- Security review

**Phase 6 (Weeks 9+)**: React Native
- Bootstrap native app
- Core screens
- Mobile CI/CD

---

## Updated Backlog Status

The `docs/task-backlog.md` has been **completely reorganized** with:

✅ All gaps identified and added as explicit tasks
✅ Tasks organized by phase (2-6) and priority
✅ Subsections for easier navigation
✅ Dependencies and blockers clearly marked
✅ Cross-references to completed tasks

**Next Action**: Review updated backlog and approve next task creation.

---

## Appendix: Comparison Matrix

| Feature/Component | Architecture Plan | Refactor Roadmap | Current State | Gap |
|------------------|-------------------|------------------|---------------|-----|
| packages/core | Required | Phase 2 | ❌ Missing | CRITICAL |
| Database Migration | Required | Phase 2 | ❌ Not Done | CRITICAL |
| /v1/generations | Required | Phase 2 | ❌ Missing | CRITICAL |
| /v1/friends | Required | Phase 2 | ❌ Missing | CRITICAL |
| /v1/images | Required | Phase 2 | ❌ Missing | CRITICAL |
| Queue Worker | Required | Phase 2 | ❌ Missing | CRITICAL |
| OpenAPI Client | Required | Phase 2 | ❌ Missing | HIGH |
| TanStack Query | Required | Phase 3 | ❌ Missing | HIGH |
| Storage + Signed URLs | Required | Phase 2 | ❌ Missing | HIGH |
| Rate Limiting | Required | Phase 4 | ❌ Missing | MEDIUM |
| Playwright E2E | Required | Phase 4 | ❌ Missing | MEDIUM |
| CI/CD Updates | Required | Phase 4 | ❌ Missing | MEDIUM |
| Load Testing (k6) | Required | Phase 4 | ❌ Missing | MEDIUM |

---

**Document Version**: 1.0
**Last Updated**: 2025-10-25
**Author**: CTO Agent
