#!/usr/bin/env bash
#
# Run comprehensive validation suite
# This script executes all validation steps in sequence

set -euo pipefail

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo "🔍 Running comprehensive validation suite..."
echo ""

# Track overall status
VALIDATION_FAILED=0

# Function to run a validation step
run_step() {
  local step_name="$1"
  local command="$2"

  echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
  echo "📋 ${step_name}"
  echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

  if eval "$command"; then
    echo -e "${GREEN}✅ ${step_name}: PASSED${NC}"
  else
    echo -e "${RED}❌ ${step_name}: FAILED${NC}"
    VALIDATION_FAILED=1
  fi
  echo ""
}

# Run validation steps
run_step "Linting" "pnpm lint"
run_step "Type Checking" "pnpm tsc --noEmit"
run_step "Tests" "pnpm test"
run_step "Build" "pnpm build"

# Optional: Security audit (non-blocking)
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "🔒 Security Audit (informational)"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
if pnpm audit --audit-level=high; then
  echo -e "${GREEN}✅ No high-severity vulnerabilities found${NC}"
else
  echo -e "${YELLOW}⚠️  High-severity vulnerabilities detected - review recommended${NC}"
fi
echo ""

# Summary
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "📊 Validation Summary"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

if [ $VALIDATION_FAILED -eq 0 ]; then
  echo -e "${GREEN}✅ All validation checks PASSED${NC}"
  echo ""
  echo "✨ Code is ready for review!"
  exit 0
else
  echo -e "${RED}❌ Some validation checks FAILED${NC}"
  echo ""
  echo "Please fix the failures above before proceeding."
  exit 1
fi
