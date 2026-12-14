import { Component, type ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

/**
 * Error boundary for major page routes.
 * Catches unexpected runtime errors and shows a user-friendly fallback
 * instead of a blank screen.
 *
 * Usage:
 *   <RouteErrorBoundary>
 *     <MyPage />
 *   </RouteErrorBoundary>
 */
export class RouteErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: { componentStack: string }) {
    // In production this would send to an error tracking service (e.g. Sentry)
    console.error('[RouteErrorBoundary]', error, info.componentStack);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: undefined });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="flex flex-col items-center justify-center py-20 px-6 text-center"
        >
          <div className="w-14 h-14 rounded-full bg-red-50 border border-red-200 flex items-center justify-center mb-5">
            <AlertTriangle size={24} className="text-red-500" />
          </div>
          <h2 className="text-[18px] font-bold text-app-dark mb-2">
            Something went wrong
          </h2>
          <p className="text-[13px] text-slate-500 max-w-sm mb-6 leading-relaxed">
            An unexpected error occurred on this page. Your data is safe.
            Please try again or refresh the page.
          </p>
          <div className="flex items-center gap-3">
            <button
              onClick={this.handleReset}
              className="px-5 py-2.5 text-[13px] font-semibold text-white bg-[#0d1f3c] hover:bg-[#1a3a5c] rounded-lg transition-colors"
            >
              Try again
            </button>
            <button
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 text-[13px] font-semibold text-slate-600 border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors"
            >
              Refresh page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
