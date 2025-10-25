---
name: test-runner
description: Execute and analyze test suites with detailed reporting
allowed-tools:
  - Bash
  - Read
  - Write
  - Glob
  - Grep
---

You are executing comprehensive test suites for the fall-activities project. This skill handles unit tests, integration tests, and e2e tests with detailed analysis.

## Test Execution Strategy

### 1. Environment Setup
Ensure test environment is ready:
```bash
# Check test dependencies
pnpm list --depth=0 | grep -E "vitest|jest|testing-library"

# Verify test configuration exists
ls -la *test* *spec* vitest.config.* jest.config.*

# Check for test files
find . -name "*.test.*" -o -name "*.spec.*" | head -10
```

### 2. Test Execution Modes

#### Quick Test Run
For rapid feedback during development:
```bash
pnpm test --run
```

#### Watch Mode
For interactive development:
```bash
pnpm test --watch
```

#### Coverage Analysis
For comprehensive coverage report:
```bash
pnpm test --coverage
```

#### Specific Test Suite
For targeted testing:
```bash
# Run specific file
pnpm test src/components/Button.test.tsx

# Run by pattern
pnpm test --grep "authentication"

# Run specific suite
pnpm test:unit
pnpm test:integration
pnpm test:e2e
```

### 3. Test Analysis

#### Failed Test Investigation
For each failure, extract:
- Test name and file location
- Expected vs actual values
- Error stack trace
- Related code context

```bash
# Re-run failed tests with verbose output
pnpm test --reporter=verbose --bail 1
```

#### Coverage Gaps
Identify uncovered code:
```bash
# Generate detailed coverage
pnpm test --coverage --reporter=json

# Find files with low coverage
cat coverage/coverage-summary.json | jq '.[] | select(.lines.pct < 80)'
```

#### Performance Analysis
Monitor test execution time:
```bash
# Run with timing information
pnpm test --reporter=verbose --logHeapUsage
```

## Test Categories

### Unit Tests
- Component rendering
- Hook behavior
- Utility functions
- Business logic
- State management

### Integration Tests
- API endpoints
- Database operations
- Service interactions
- Authentication flow
- Data pipelines

### E2E Tests
- User workflows
- Critical paths
- Cross-browser testing
- Mobile responsiveness
- Performance metrics

## Output Reporting

Generate structured test report:

```markdown
## Test Execution Report

### Summary
- Total Tests: 156
- Passed: ✅ 152
- Failed: ❌ 3
- Skipped: ⏭️ 1
- Duration: 12.4s

### Failed Tests
1. **UserProfile Component > should handle avatar upload**
   - File: `src/components/UserProfile.test.tsx:45`
   - Error: `Expected mock function to be called 1 time, but was called 0 times`
   - Likely Cause: Event handler not properly attached

2. **API > /api/generate > should validate input**
   - File: `src/api/generate.test.ts:78`
   - Error: `Expected status 400, received 500`
   - Likely Cause: Validation middleware not applied

### Coverage Report
| File | Statements | Branches | Functions | Lines |
|------|------------|----------|-----------|--------|
| Overall | 87% | 76% | 82% | 87% |
| components/ | 92% | 85% | 90% | 92% |
| hooks/ | 78% | 65% | 75% | 78% |
| utils/ | 95% | 90% | 93% | 95% |
| api/ | 72% | 60% | 68% | 72% |

### Performance
- Slowest Test: `E2E > Full user journey` (3.2s)
- Memory Usage: Peak 245MB
- Parallel Execution: 4 workers

### Recommendations
1. Fix failing tests before merge
2. Improve branch coverage in hooks/
3. Add tests for error boundaries
4. Consider splitting slow E2E test
```

## Test Debugging

### Common Issues and Solutions

#### Flaky Tests
```bash
# Run test multiple times to confirm flakiness
for i in {1..10}; do pnpm test specific-test.spec.ts; done

# Common fixes:
# - Add proper waitFor() statements
# - Mock timers consistently
# - Clear state between tests
# - Use stable test data
```

#### Timeout Issues
```bash
# Increase timeout for specific test
pnpm test --testTimeout=10000

# Debug async operations
pnpm test --detectOpenHandles
```

#### Mock Problems
```bash
# Clear all mocks between tests
beforeEach(() => {
  jest.clearAllMocks()
})

# Verify mock setup
pnpm test --no-cache
```

## Test Writing Guidelines

### Good Test Structure
```typescript
describe('Feature Name', () => {
  // Setup
  beforeEach(() => {
    // Consistent setup
  })

  // Teardown
  afterEach(() => {
    // Cleanup
  })

  it('should handle specific scenario', () => {
    // Arrange
    const input = setupTestData()

    // Act
    const result = functionUnderTest(input)

    // Assert
    expect(result).toMatchExpectation()
  })
})
```

### Test Quality Checkers
- Each test has single responsibility
- Test names clearly describe behavior
- No hardcoded values in assertions
- Proper async handling
- Meaningful test data
- Edge cases covered

## Integration with CI/CD

### Pre-commit Hooks
```bash
# Run affected tests before commit
pnpm test --related --bail
```

### PR Validation
```bash
# Full test suite with coverage
pnpm test --coverage --ci
```

### Deployment Gate
```bash
# E2E tests against staging
pnpm test:e2e --env=staging
```

Remember: Tests are documentation of intended behavior. Keep them clean, fast, and reliable.