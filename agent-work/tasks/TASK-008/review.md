# Review Notes
- Findings: :white_check_mark: No issues discovered. Instrumentation now lives at `apps/web/src/instrumentation.ts`, and the build emits both `instrumentation.js` and `edge-instrumentation.js`, so server/edge Sentry initialises correctly. Client config and docs look good.
- Validation rerun:
  - `pnpm install --force --prefer-offline`
  - `pnpm lint`
  - `pnpm --filter web build`
- Verdict: pass
