import * as Sentry from "@sentry/nextjs";

const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN ?? "";

const environment =
  process.env.NEXT_PUBLIC_SENTRY_ENVIRONMENT ??
  process.env.NODE_ENV;

const tracesSampleRate = (() => {
  const raw =
    process.env.NEXT_PUBLIC_SENTRY_TRACES_SAMPLE_RATE;
  if (!raw) {
    return 0.1;
  }
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : 0.1;
})();

Sentry.init({
  dsn,
  enabled: Boolean(dsn),
  environment,
  tracesSampleRate,
});
