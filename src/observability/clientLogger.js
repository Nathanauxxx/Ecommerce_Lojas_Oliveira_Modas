/* eslint-disable no-console */
import { captureClientError, captureClientWarning } from './sentryClient';

const LEVELS = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

const SENSITIVE_KEYS = /(password|token|secret|authorization|card|cvv)/i;
const DEFAULT_LEVEL = process.env.NODE_ENV === 'development' ? 'debug' : 'info';

const configuredLevel = (process.env.REACT_APP_LOG_LEVEL || DEFAULT_LEVEL).toLowerCase();
const minLevel = LEVELS[configuredLevel] || LEVELS.info;
const enableClientLogs =
  (
    process.env.REACT_APP_ENABLE_CLIENT_LOGS || process.env.NODE_ENV === 'development'
  ).toString() === 'true';
const remoteEndpoint = (process.env.REACT_APP_LOG_ENDPOINT || '').trim();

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

const canLog = (level) => LEVELS[level] >= minLevel;

const sendRemote = (payload) => {
  if (!remoteEndpoint) return;
  const body = JSON.stringify(payload);
  try {
    if (navigator.sendBeacon) {
      navigator.sendBeacon(remoteEndpoint, body);
      return;
    }
    fetch(remoteEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      keepalive: true,
    }).catch(() => undefined);
  } catch {
    // ignore remote logging failures in client
  }
};

const buildPayload = (level, event, context, error) => {
  const payload = {
    level,
    event,
    environment: process.env.REACT_APP_ENV || process.env.NODE_ENV || 'unknown',
    timestamp: new Date().toISOString(),
    path: window.location.pathname,
    context: sanitize(context || {}),
  };

  if (error) {
    payload.error = {
      message: error.message || String(error),
      stack: error.stack || null,
      name: error.name || 'Error',
    };
  }

  return payload;
};

export const logClient = (level, event, context = {}, error = null) => {
  if (!canLog(level)) return;
  const payload = buildPayload(level, event, context, error);

  if (enableClientLogs) {
    if (level === 'error') console.error(event, payload);
    else if (level === 'warn') console.warn(event, payload);
    else console.info(event, payload);
  }

  if (level === 'error') {
    captureClientError(event, payload.context, error);
  } else if (level === 'warn') {
    captureClientWarning(event, payload.context);
  }

  if (level === 'warn' || level === 'error') {
    sendRemote(payload);
  }
};

export const logInfo = (event, context = {}) => logClient('info', event, context);
export const logWarning = (event, context = {}) => logClient('warn', event, context);
export const logError = (event, context = {}, error = null) =>
  logClient('error', event, context, error);
