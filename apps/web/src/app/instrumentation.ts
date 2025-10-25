import * as Sentry from "@sentry/nextjs";

const environment =
  process.env.SENTRY_ENVIRONMENT ??
  process.env.NEXT_PUBLIC_SENTRY_ENVIRONMENT ??
  process.env.NODE_ENV;

const tracesSampleRate = (() => {
  const raw =
    process.env.SENTRY_TRACES_SAMPLE_RATE ??
    process.env.NEXT_PUBLIC_SENTRY_TRACES_SAMPLE_RATE;
  if (!raw) {
    return 0.1;
  }
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : 0.1;
})();

export function register(): void {
  const dsn =
    process.env.SENTRY_DSN ??
    process.env.NEXT_PUBLIC_SENTRY_DSN;

  if (!dsn) {
    return;
  }

  const options = {
    dsn,
    environment,
    tracesSampleRate,
    enabled: Boolean(dsn),
  };

  if (process.env.NEXT_RUNTIME === "edge") {
    Sentry.init(options);
    return;
  }

  if (process.env.NEXT_RUNTIME === "nodejs") {
    Sentry.init(options);
  }
}
