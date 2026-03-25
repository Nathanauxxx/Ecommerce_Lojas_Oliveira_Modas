import { logError } from './clientLogger';

let initialized = false;

export const initGlobalErrorHandlers = () => {
  if (initialized) return;
  initialized = true;

  window.addEventListener('error', (event) => {
    logError(
      'ui.global_error',
      {
        source: event.filename || 'unknown',
        line: event.lineno || null,
        column: event.colno || null,
      },
      event.error || new Error(event.message || 'Global error')
    );
  });

  window.addEventListener('unhandledrejection', (event) => {
    const reason = event.reason;
    const asError = reason instanceof Error ? reason : new Error(String(reason));
    logError('ui.unhandled_rejection', {}, asError);
  });
};
