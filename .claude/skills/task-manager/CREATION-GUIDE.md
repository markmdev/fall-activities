# Task Creation Guide

Comprehensive guide for creating new task briefs using the task-manager Skill.

## When to Create a Task

Create a task when:
- Work requires structured requirements and validation
- Implementation spans multiple files or features
- Changes need review before merging
- Documentation of decisions is important
- Work should be isolated in a git worktree

## Creation Process

### Step 1: Run Helper Script

```bash
python .claude/skills/task-manager/scripts/create_task.py
```

**What the script does**:
- Determines next available task ID (TASK-009, TASK-010, etc.)
- Creates folder at `agent-work/tasks/TASK-###/`
- Creates empty files: `TASK-###.yaml`, `notes.md`, `review.md`, `patch.diff`
- Returns task ID for you to use

**What the script does NOT do**:
- Fill in any content
- Generate requirements
- Create descriptions

### Step 2: Fill in the YAML Brief

Use the template at [templates/task.yaml.template](templates/task.yaml.template) and customize based on user's request.

Reference the template file for complete structure. Key sections:

#### Title
- Clear, concise, action-oriented
- Under 80 characters
- Imperative mood: "Implement X", "Fix Y", "Refactor Z"
- Example: "Implement Redis caching for API responses"

#### Summary
Must include three parts:

**Context**: Why this task exists
- What problem does it solve?
- What gap does it fill?
- What pain point does it address?

**Impact**: Value it delivers
- What improves after completion?
- Who benefits?
- What becomes possible?

**Alignment**: How it fits the roadmap
- Which strategic goal does it support?
- How does it relate to other work?
- Why now vs. later?

#### Requirements

Define 3-6 specific, testable requirements:

**Good requirement**:
```yaml
- id: R1
  description: Implement Redis caching layer with 5-minute TTL for GET /api/activities endpoint
  status: todo
```

**Poor requirement**:
```yaml
- id: R1
  description: Add caching
  status: todo
```

**Requirements checklist**:
- [ ] Specific and measurable
- [ ] Independently verifiable
- [ ] Clear acceptance criteria
- [ ] Realistic scope
- [ ] Status field present (todo/in-progress/done/blocked)

#### Deliverables

List concrete outputs with paths:

**Good deliverables**:
```yaml
deliverables:
  - Redis caching middleware at apps/api/src/middleware/cache.ts
  - Cache configuration in apps/api/src/lib/cache.ts
  - Tests for cache layer in apps/api/src/middleware/cache.test.ts
  - Updated API documentation with caching behavior
```

**Poor deliverables**:
```yaml
deliverables:
  - Code changes
  - Tests
  - Docs
```

#### Implementation Notes

Provide architectural guidance and constraints:

```yaml
implementation_notes:
  - Follow conventions in @conventions.md
  - Use ioredis package (already in dependencies)
  - Cache only GET requests with 200 responses
  - Include cache hit/miss metrics
  - Implement cache invalidation strategy
  - Handle Redis connection failures gracefully
  - Consider rate limiting implications
```

Include:
- Architectural constraints
- Technology choices (with rationale if not obvious)
- Security considerations
- Performance requirements
- Edge cases to handle
- Breaking changes and migration paths

#### Validation

Specify how to verify success:

```yaml
validation:
  commands:
    - pnpm lint
    - pnpm test
    - pnpm build
  manual_steps:
    - Verify cache hit on repeated requests
    - Confirm cache invalidation works
    - Test Redis connection failure handling
    - Check metrics are recorded correctly
```

#### Resources

Link to relevant documentation and code:

```yaml
resources:
  docs:
    - conventions.md
    - docs/architecture-plan.md
    - docs/api-reference.md
  code_paths:
    - apps/api/src/routes/activities.ts (endpoint to cache)
    - apps/api/src/middleware/ (add cache middleware)
    - apps/api/src/lib/ (cache configuration)
```

### Step 3: Write the YAML to File

Use the Write tool to save your customized YAML:

```
Write to: agent-work/tasks/TASK-###/TASK-###.yaml
```

## Task Creation Guidelines

### Title Guidelines
- Action-oriented (start with verb)
- Specific (not "Improve performance" but "Optimize database queries in activity feed")
- Concise (under 80 characters)
- Professional (no emojis or casual language)

### Summary Guidelines
- 2-4 paragraphs
- Include Context, Impact, Alignment
- Focus on WHY, not just WHAT
- Reference strategic goals or roadmap items
- Provide enough context for future readers

### Requirements Guidelines

**Number**: 3-6 requirements per task
- Too few (1-2): Task scope too narrow
- Too many (7+): Task scope too large, consider splitting

**Quality**: Each requirement should be:
- **Specific**: Clear what needs to be done
- **Measurable**: Can verify completion
- **Achievable**: Within executor's capability
- **Relevant**: Contributes to task goal
- **Testable**: Can be validated

**Status values**:
- `todo`: Not yet started
- `in-progress`: Currently being worked on
- `done`: Completed and validated
- `blocked`: Cannot proceed (document blocker in notes)

### Deliverables Guidelines

Be explicit about:
- File paths (exact locations)
- What gets created vs. modified
- Test coverage expectations
- Documentation requirements

Always include:
- Implementation code
- Tests for new functionality
- Updated documentation

### Implementation Notes Guidelines

Provide guidance on:
- **Architecture**: How does this fit the system?
- **Technology**: Which tools/libraries to use?
- **Security**: What risks to consider?
- **Performance**: What targets to meet?
- **Breaking changes**: How to migrate?

Don't micromanage:
- Let executor choose implementation details
- Focus on constraints and requirements
- Trust executor's technical judgment
- Provide rationale for mandatory choices

## Common Task Patterns

### Feature Implementation Task

```yaml
id: TASK-009
title: Implement user authentication with Clerk
status: pending
summary: |
  Context: Users need to sign in to save preferences and access personalized features.
  Impact: Enables user accounts, preferences, and future paid features.
  Alignment: Required for Q4 monetization roadmap.

requirements:
  - id: R1
    description: Integrate Clerk SDK and configure authentication providers
    status: todo
  - id: R2
    description: Implement protected routes with authentication middleware
    status: todo
  - id: R3
    description: Add user session management and state persistence
    status: todo
  - id: R4
    description: Create tests for authentication flows and edge cases
    status: todo

deliverables:
  - Clerk configuration at apps/web/src/lib/clerk.ts
  - Authentication middleware at apps/web/src/middleware/auth.ts
  - Protected route examples
  - Test suite at apps/web/src/lib/clerk.test.ts
```

### Bug Fix Task

```yaml
id: TASK-010
title: Fix timeout error in activity image generation
status: pending
summary: |
  Context: Users report 504 errors when generating images with complex backgrounds.
  Impact: 15% of image generation attempts fail, causing user frustration.
  Alignment: Critical user experience issue blocking growth.

requirements:
  - id: R1
    description: Identify root cause of timeout (profiling + logs)
    status: todo
  - id: R2
    description: Implement fix with proper error handling
    status: todo
  - id: R3
    description: Add tests to prevent regression
    status: todo
  - id: R4
    description: Verify fix resolves reported issues
    status: todo

deliverables:
  - Root cause analysis in notes.md
  - Fix implementation
  - Regression tests
  - Performance metrics showing improvement
```

### Refactoring Task

```yaml
id: TASK-011
title: Refactor ActivityCard component into smaller components
status: pending
summary: |
  Context: ActivityCard component is 450 lines, difficult to test and maintain.
  Impact: Improves code quality, test coverage, and development velocity.
  Alignment: Technical debt reduction from Q4 roadmap.

requirements:
  - id: R1
    description: Split into ActivityHeader, ActivityBody, ActivityActions components
    status: todo
  - id: R2
    description: Maintain existing functionality (no behavior changes)
    status: todo
  - id: R3
    description: Improve test coverage from 60% to >80%
    status: todo
  - id: R4
    description: Document component API and usage
    status: todo

deliverables:
  - Refactored components in apps/web/src/components/activity/
  - Updated tests with improved coverage
  - Component documentation
  - Migration guide if props changed
```

## Examples

For complete examples, see [examples/task-examples.md](examples/task-examples.md).

## Best Practices

### Right-Sizing Tasks

**Good task scope**:
- Completable in 1-3 days
- 3-6 testable requirements
- Single logical feature or fix
- Clear success criteria

**Task too small** (combine into larger task):
- Single file change
- Trivial update
- No testing needed

**Task too large** (split into multiple tasks):
- 7+ requirements
- Multiple unrelated features
- Would take >1 week
- Unclear dependencies

### Clear Communication

Write for:
- **Executor**: Needs to understand what to build
- **Reviewer**: Needs to validate correctness
- **Future CTO**: Needs context for decisions
- **Future developers**: Need to understand why

Provide:
- Context (why this exists)
- Rationale (why this approach)
- Constraints (what limits choices)
- Success criteria (how to verify)

### Requirements Quality

Each requirement should answer:
- **What**: Specific functionality or fix
- **How**: Implementation approach (if constrained)
- **Why**: Purpose or benefit (if not obvious)
- **Acceptance**: How to verify completion

Use specific language:
- ✅ "Implement Redis caching with 5-minute TTL"
- ❌ "Add caching"

- ✅ "Handle Redis connection failures with fallback to direct DB queries"
- ❌ "Handle errors"

### Resource Linking

Link to:
- Relevant documentation files
- Code that will be modified
- Related tasks (if any)
- External references (RFCs, specs, etc.)

Example:
```yaml
resources:
  docs:
    - conventions.md
    - docs/architecture-plan.md
    - https://redis.io/docs/manual/patterns/
  code_paths:
    - apps/api/src/routes/activities.ts
    - apps/api/src/middleware/
  related_tasks:
    - TASK-007 (database optimization)
```

## Validation Checklist

Before completing task creation, verify:

- [ ] Task ID is correct (next sequential number)
- [ ] Title is clear and under 80 characters
- [ ] Summary includes Context, Impact, Alignment
- [ ] 3-6 requirements, each specific and testable
- [ ] All requirements have status field
- [ ] Deliverables list specific files/outputs
- [ ] Implementation notes provide guidance
- [ ] Validation commands specified
- [ ] Resources linked (docs and code paths)
- [ ] YAML is valid syntax
- [ ] File saved to correct location

## After Creation

Once task YAML is complete:
1. Review for completeness
2. Ensure requirements are clear
3. Verify resources are linked
4. Ready for publishing (see [PUBLISHING-GUIDE.md](PUBLISHING-GUIDE.md))

Remember: Quality task briefs lead to quality implementation. Take time to write clear, comprehensive requirements.
