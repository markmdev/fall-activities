---
name: validation
description: Run comprehensive validation suite including linting, type checking, tests, and build verification. Use when code needs quality checking before review or merge, or when user requests validation, quality check, or testing.
allowed-tools:
  - Bash
  - Read
---

# Validation Skill

Comprehensive code quality validation for the fall-activities project.

## When to Use

Auto-activate when user:
- Requests validation: "Run validation", "Check code quality", "Validate the code"
- Before completing a task: "Is the code ready?", "Check if everything passes"
- After making changes: "Did I break anything?", "Run the checks"
- Before creating a PR: "Ready for review?", "Run all checks"

## Quick Validation

**Run the complete validation suite:**
```bash
bash .claude/skills/validation/scripts/run_validation.sh
```

This automatically runs:
1. **Linting** (`pnpm lint`) - Code style and quality
2. **Type Checking** (`pnpm tsc --noEmit`) - TypeScript compilation
3. **Tests** (`pnpm test`) - Test suite execution
4. **Build** (`pnpm build`) - Production build verification
5. **Security Audit** (`pnpm audit`) - Vulnerability scan (informational)

The script provides colored output showing pass/fail for each step.

## Individual Validation Steps

If you need to run specific checks:

### Linting Only
```bash
pnpm lint
```

Fix auto-fixable issues:
```bash
pnpm lint --fix
```

### Type Checking Only
```bash
pnpm tsc --noEmit
```

### Tests Only
```bash
pnpm test
```

With coverage:
```bash
pnpm test --coverage
```

### Build Only
```bash
pnpm build
```

## Output Format

Provide a structured validation report:

```markdown
## Validation Results

### Summary
- Linting: ✅ Passed
- Type Checking: ✅ Passed
- Tests: ✅ Passed (45 tests, 87% coverage)
- Build: ✅ Passed (12.4s, 2.3MB)
- Security: ⚠️  1 moderate vulnerability (review recommended)

### Status
✅ All critical validation checks PASSED

Code is ready for review!
```

If validation fails:

```markdown
## Validation Results

### Summary
- Linting: ✅ Passed
- Type Checking: ❌ FAILED (3 errors)
- Tests: ✅ Passed
- Build: ⚠️  Passed with warnings

### Type Errors
1. `src/components/Button.tsx:15` - Type 'string' not assignable to 'ReactNode'
2. `src/hooks/useAuth.ts:23` - Missing return type annotation
3. `apps/api/src/routes/cache.ts:42` - Property 'ttl' does not exist on type 'CacheOptions'

### Action Required
Fix the 3 TypeScript errors listed above before proceeding.
```

## Error Recovery

### Common Lint Errors
- **Auto-fixable**: Run `pnpm lint --fix`
- **Config issues**: Check `.eslintrc.js` and `prettier.config.js`
- **Import order**: ESLint will suggest correct order

### Common Type Errors
- **Missing imports**: Add type imports from proper packages
- **Type mismatches**: Check function signatures and return types
- **Missing types**: May need to update `@types/*` packages or create custom types

### Common Test Failures
- **Flaky tests**: Run test multiple times to confirm
- **Environment issues**: Check test setup and mocks
- **Timing issues**: Add proper `waitFor` or `await` statements
- **Mock problems**: Verify mocks are properly configured and reset

### Common Build Failures
- **Dependencies**: Run `pnpm install` to ensure all deps installed
- **Environment variables**: Check `.env.example` for required vars
- **Circular dependencies**: Check import chains
- **Cache issues**: Clear with `pnpm clean` or `rm -rf .next`

## Integration with Task Workflow

### During Implementation (Executor)
1. Run validation periodically while implementing
2. Fix issues as they arise (don't accumulate)
3. Run full validation before marking task complete
4. Document validation results in `notes.md`

### During Review (Reviewer)
1. Run validation suite as first step
2. All checks must pass for approval
3. Document any failures in `review.md`
4. Request changes if validation fails

### Before Merge (CTO)
1. Confirm validation passed in review
2. Re-run if significant time has passed
3. Only merge if all checks pass

## Best Practices

1. **Run early and often**: Don't wait until the end
2. **Fix immediately**: Don't accumulate errors
3. **Check coverage**: Aim for >80% test coverage
4. **Review warnings**: Even if they don't fail, address them
5. **Security matters**: Review and address audit findings

## Exit Criteria

**Ready for review when**:
- ✅ All lint rules pass
- ✅ No TypeScript errors
- ✅ All tests pass
- ✅ Build succeeds without errors
- ✅ No critical security vulnerabilities

**Not ready if**:
- ❌ Any validation step fails
- ❌ Test coverage dropped significantly
- ❌ Build warnings about bundle size
- ❌ High-severity security vulnerabilities

Remember: Validation is your safety net. All checks must pass before merge.