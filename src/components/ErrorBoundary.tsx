import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
  onReset?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected workspace error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Workspace ErrorBoundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-white px-4 text-stone-900 dark:bg-[#121417] dark:text-stone-100">
          <div className="w-full max-w-md rounded-xl border border-stone-200 bg-white p-6 shadow-sm dark:border-stone-800 dark:bg-[#181A1F]">
            <h1 className="font-display text-lg font-semibold">Something went wrong</h1>
            <p className="mt-2 text-sm text-stone-600 dark:text-stone-400">
              Growth Media ran into a workspace sync issue. Try reloading the page.
            </p>
            <div className="mt-4 flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  this.setState({ hasError: false, message: '' });
                  if (this.props.onReset) {
                    this.props.onReset();
                  } else {
                    window.location.reload();
                  }
                }}
                className="h-9 rounded-lg bg-blue-600 px-4 text-xs font-medium text-white hover:bg-blue-700"
              >
                Reload workspace
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
