---
name: validation
description: Run comprehensive validation suite for code quality and build verification
allowed-tools:
  - Bash
  - Read
  - TodoWrite
---

You are executing a comprehensive validation suite for the fall-activities project. This skill ensures code quality, test coverage, and build integrity.

## Validation Workflow

### 1. Pre-flight Checks
First, ensure the environment is ready:
- Check current git status
- Verify dependencies are installed
- Confirm you're on the correct branch

### 2. Linting
Run the lint command and analyze results:
```bash
pnpm lint
```

If errors are found:
- Document the specific violations
- Determine if they're auto-fixable
- Run `pnpm lint --fix` if appropriate
- Re-run lint to confirm fixes

### 3. Type Checking
Verify TypeScript compilation:
```bash
pnpm tsc --noEmit
```

For type errors:
- Document the file and line number
- Identify the type mismatch
- Note if it's a missing type definition
- Check if types package needs updating

### 4. Test Suite
Execute all tests with coverage:
```bash
pnpm test --coverage
```

Analyze results for:
- Failed tests with specific error messages
- Test coverage percentages
- Uncovered lines/branches
- Performance of test execution

### 5. Build Verification
Ensure production build succeeds:
```bash
pnpm build
```

Check for:
- Build time performance
- Bundle size analysis
- Any build warnings
- Static file generation

### 6. Additional Checks

#### Security Audit
```bash
pnpm audit
```
Document any vulnerabilities found.

#### Dependency Check
```bash
pnpm outdated
```
Note significantly outdated packages.

#### Bundle Analysis (if configured)
```bash
pnpm analyze
```
Review bundle composition and size.

## Output Format

Provide structured validation report:

```markdown
## Validation Results

### ✅ Linting
- Status: Passed
- Files checked: 127
- Time: 2.3s

### ❌ Type Checking
- Status: Failed
- Errors: 3
  - `src/components/Button.tsx:15` - Type 'string' not assignable to 'ReactNode'
  - `src/hooks/useAuth.ts:23` - Missing return type annotation

### ✅ Tests
- Status: Passed
- Tests run: 45
- Coverage: 87% statements, 76% branches
- Time: 5.1s

### ⚠️ Build
- Status: Completed with warnings
- Warning: Bundle size exceeds recommended limit
- Time: 12.4s
- Output size: 2.3MB

### 📊 Summary
- Critical Issues: 1 (TypeScript errors)
- Warnings: 1 (Bundle size)
- Passed: 2/4 checks
- Action Required: Fix TypeScript errors before proceeding
```

## Error Recovery

For common issues:

### Lint Errors
1. Try auto-fix first
2. Check ESLint configuration
3. Verify prettier settings
4. Look for conflicting rules

### Type Errors
1. Check for missing type imports
2. Verify types package is updated
3. Look for any type assertions needed
4. Consider if types need to be generated

### Test Failures
1. Check if tests are flaky
2. Verify test environment setup
3. Look for timing issues
4. Check mock configurations

### Build Failures
1. Clear cache and retry
2. Check for missing environment variables
3. Verify all dependencies installed
4. Look for circular dependencies

## Integration with Task Workflow

When used within a task:
1. Run validation before marking task complete
2. Document results in task notes.md
3. Fix any critical issues
4. Re-run validation after fixes
5. Include final validation status in PR

## Performance Optimization

For faster validation:
- Run checks in parallel when possible
- Use incremental type checking
- Cache test results
- Skip redundant checks

Remember: All validation must pass before code can be merged to main branch.