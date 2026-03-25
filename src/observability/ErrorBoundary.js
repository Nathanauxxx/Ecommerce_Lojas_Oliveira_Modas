import React from 'react';
import { logError } from './clientLogger';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    logError(
      'ui.error_boundary',
      {
        componentStack: errorInfo?.componentStack || '',
      },
      error
    );
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center px-6 text-center">
          <h1 className="text-2xl font-semibold text-zinc-900">Algo deu errado</h1>
          <p className="mt-3 text-sm text-zinc-600">
            O erro foi registrado e nossa equipe pode investigar.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-6 rounded-full border border-zinc-300 px-5 py-2 text-sm font-semibold text-zinc-800"
          >
            Recarregar pagina
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
