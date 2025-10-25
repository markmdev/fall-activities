## Discussion Log
- Baseline: `pnpm lint` reported 16 errors / 22 warnings (`no-explicit-any`, `react/no-unescaped-entities`, unused imports).
- Replaced `any` usage in feed/friends APIs with typed participant and friendship helpers.
- Added DTOs for generated images to avoid loose typing in gallery client.
- Converted async helpers to `useCallback` to satisfy exhaustive-deps and cleaned unused imports/copy.
- Final `pnpm lint` run succeeded; no outstanding violations.

## Outcome
- Lint pipeline green; type safety improved across API and UI layers.
- No follow-up work required.
- Ready for review.
