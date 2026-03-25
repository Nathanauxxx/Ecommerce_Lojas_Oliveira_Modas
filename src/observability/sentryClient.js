import * as Sentry from '@sentry/react';

const SENSITIVE_KEYS = /(password|token|secret|authorization|card|cvv)/i;
const rawDsn = (process.env.REACT_APP_SENTRY_DSN_PUBLIC || '').trim();
const rawTraceRate = Number.parseFloat(
  process.env.REACT_APP_SENTRY_TRACES_SAMPLE_RATE || '0'
);
const tracesSampleRate = Number.isFinite(rawTraceRate)
  ? Math.max(0, Math.min(rawTraceRate, 1))
  : 0;
const isEnabled = Boolean(rawDsn);
let initialized = false;

const sanitize = (value) => {
  if (Array.isArray(value)) {
    return value.map((item) => sanitize(item));
  }
  if (value && typeof value === 'object') {
    return Object.entries(value).reduce((acc, [key, item]) => {
      acc[key] = SENSITIVE_KEYS.test(key) ? '***REDACTED***' : sanitize(item);
      return acc;
    }, {});
  }
  if (typeof value === 'string' && /bearer\s+/i.test(value)) {
    return 'Bearer ***REDACTED***';
  }
  return value;
};

const beforeSend = (event) => {
  const nextEvent = { ...event };

  if (nextEvent.request) {
    nextEvent.request = sanitize(nextEvent.request);
  }

  if (nextEvent.extra) {
    nextEvent.extra = sanitize(nextEvent.extra);
  }

  if (nextEvent.user) {
    nextEvent.user = {
      id: nextEvent.user.id,
      username: nextEvent.user.username,
    };
  }

  return nextEvent;
};

export const initSentry = () => {
  if (!isEnabled || initialized) return false;
  initialized = true;

  Sentry.init({
    dsn: rawDsn,
    environment: process.env.REACT_APP_ENV || process.env.NODE_ENV || 'development',
    release: process.env.REACT_APP_RELEASE || undefined,
    tracesSampleRate,
    sendDefaultPii: false,
    beforeSend,
  });

  return true;
};

export const captureClientError = (event, context = {}, error = null) => {
  if (!isEnabled || !initialized) return;
  Sentry.withScope((scope) => {
    scope.setTag('event_name', event || 'ui.error');
    scope.setContext('context', sanitize(context));
    if (error) {
      Sentry.captureException(error);
      return;
    }
    Sentry.captureMessage(event || 'ui.error', 'error');
  });
};

export const captureClientWarning = (event, context = {}) => {
  if (!isEnabled || !initialized) return;
  Sentry.withScope((scope) => {
    scope.setTag('event_name', event || 'ui.warning');
    scope.setContext('context', sanitize(context));
    Sentry.captureMessage(event || 'ui.warning', 'warning');
  });
};
