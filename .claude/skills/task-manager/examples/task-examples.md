# Task Creation Examples

This document provides examples of well-structured tasks to guide task creation.

## Example 1: Feature Implementation

**User Request**: "Create a task for implementing Redis caching for API responses"

**Generated Task** (TASK-009):

```yaml
id: TASK-009
title: Implement Redis caching for API responses
status: pending
summary: |
  Add Redis caching layer to improve API response times and reduce database load.

  Context: Current API endpoints hit the database on every request, causing
  performance issues under load.

  Impact: Expected 70% reduction in database queries and 50% improvement in
  average response time for read operations.

  Alignment: Part of performance optimization roadmap (Q4 2024).

requirements:
  - id: R1
    description: Set up Redis client and connection configuration
    status: todo
  - id: R2
    description: Implement caching layer for GET endpoints with TTL
    status: todo
  - id: R3
    description: Add cache invalidation logic for write operations
    status: todo
  - id: R4
    description: Add tests for cache hit/miss scenarios
    status: todo
  - id: R5
    description: Document caching strategy and configuration
    status: todo

deliverables:
  - Redis client setup in apps/api/src/lib/redis.ts
  - Caching middleware in apps/api/src/middleware/cache.ts
  - Cache invalidation in write endpoints
  - Test coverage (>80%) for caching logic
  - Documentation in docs/caching-strategy.md

implementation_notes:
  - Use ioredis library for Redis client
  - Default TTL: 5 minutes for dynamic data, 1 hour for static
  - Cache keys should include API version and resource ID
  - Handle Redis connection failures gracefully (fallback to DB)
  - Consider cache warming for frequently accessed resources
  - Add monitoring for cache hit/miss rates

validation:
  commands:
    - pnpm lint
    - pnpm --filter api test
    - pnpm --filter api build
  manual_steps:
    - Verify cache hit rates in development
    - Test cache invalidation on update operations
    - Confirm graceful degradation when Redis is unavailable
    - Load test to verify performance improvements

resources:
  docs:
    - conventions.md
    - docs/architecture-plan.md
    - docs/external-services/redis.md
  code_paths:
    - apps/api/src/lib/
    - apps/api/src/middleware/
    - apps/api/src/routes/

review:
  checklist: agent-work/review-checklist.md
```

## Example 2: Bug Fix

**User Request**: "Create a task to fix authentication timeout issues"

**Generated Task** (TASK-010):

```yaml
id: TASK-010
title: Fix authentication session timeout issues
status: pending
summary: |
  Users are experiencing unexpected logouts after short periods of inactivity.

  Context: Authentication sessions are expiring prematurely (< 15 minutes),
  causing user frustration and data loss in forms.

  Impact: Improves user experience and reduces support tickets related to
  unexpected logouts.

  Alignment: Addresses critical user-reported issue (bug #234).

requirements:
  - id: R1
    description: Identify root cause of premature session expiration
    status: todo
  - id: R2
    description: Fix session timeout configuration
    status: todo
  - id: R3
    description: Add session refresh on user activity
    status: todo
  - id: R4
    description: Add tests to prevent regression
    status: todo

deliverables:
  - Fixed session timeout configuration
  - Session refresh logic in authentication middleware
  - Tests covering timeout and refresh scenarios
  - Documentation of session management behavior

implementation_notes:
  - Review Clerk session configuration
  - Session timeout should be 24 hours with refresh on activity
  - Ensure proper token rotation for security
  - Handle edge cases (tab sleep, offline scenarios)
  - Test across browsers and devices

validation:
  commands:
    - pnpm lint
    - pnpm test
    - pnpm build
  manual_steps:
    - Verify sessions persist for 24 hours
    - Confirm activity extends session
    - Test inactive session properly expires
    - Cross-browser verification

resources:
  docs:
    - docs/external-services/clerk.md
    - docs/authentication.md
  code_paths:
    - apps/web/src/middleware.ts
    - apps/web/src/lib/auth.ts

review:
  checklist: agent-work/review-checklist.md
```

## Example 3: Refactoring

**User Request**: "Create a task to refactor the image generation component"

**Generated Task** (TASK-011):

```yaml
id: TASK-011
title: Refactor image generation component for better maintainability
status: pending
summary: |
  Current ActivityImageWizard component has grown to 800+ lines with
  multiple responsibilities, making it difficult to test and maintain.

  Context: Component handles form state, API calls, file uploads, and UI
  rendering all in one file.

  Impact: Improves code maintainability, testability, and developer velocity
  for future image generation features.

  Alignment: Part of technical debt reduction initiative.

requirements:
  - id: R1
    description: Split component into smaller, focused components
    status: todo
  - id: R2
    description: Extract business logic into custom hooks
    status: todo
  - id: R3
    description: Improve test coverage to >90%
    status: todo
  - id: R4
    description: Maintain existing functionality and UI
    status: todo

deliverables:
  - Refactored component structure in apps/web/src/components/generate/
  - Custom hooks in apps/web/src/hooks/useImageGeneration.ts
  - Test coverage >90% for all new/changed files
  - No breaking changes to existing functionality

implementation_notes:
  - Follow component composition patterns from existing codebase
  - Extract API calls to hooks (useImageGeneration, useFileUpload)
  - Separate presentation from business logic
  - Maintain existing prop interfaces for backward compatibility
  - Use TypeScript strictly - no any types
  - Add JSDoc comments for complex logic

validation:
  commands:
    - pnpm lint
    - pnpm test
    - pnpm build
  manual_steps:
    - Verify all existing functionality works unchanged
    - Test image upload and generation flow end-to-end
    - Confirm proper error handling
    - Check accessibility (keyboard navigation, screen readers)

resources:
  docs:
    - conventions.md
    - docs/architecture-plan.md
    - docs/refactor-roadmap.md
  code_paths:
    - apps/web/src/components/generate/ActivityImageWizard.tsx
    - apps/web/src/hooks/
    - apps/web/src/components/generate/

review:
  checklist: agent-work/review-checklist.md
```

## Task Creation Guidelines

### Title
- Clear, concise, action-oriented
- Under 80 characters
- Imperative mood ("Implement", "Fix", "Refactor")

### Summary
- **Context**: Why does this task exist?
- **Impact**: What value does it deliver?
- **Alignment**: How does it fit the roadmap?

### Requirements
- Specific and testable
- Each requirement should be independently verifiable
- Use clear acceptance criteria
- 3-6 requirements is ideal

### Deliverables
- Concrete outputs with file paths
- Include tests and documentation
- Specify success criteria

### Implementation Notes
- Architectural constraints
- Technology choices
- Security considerations
- Performance requirements
- Edge cases to handle

### Validation
- Automated commands that must pass
- Manual testing steps
- Edge case verification

### Resources
- Relevant documentation
- Code paths to review
- External references
