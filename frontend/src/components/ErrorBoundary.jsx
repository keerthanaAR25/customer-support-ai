import { Component } from "react";
import { AlertTriangle, RotateCcw, WifiOff } from "lucide-react";

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    // eslint-disable-next-line no-console
    console.error("Nova Support UI crashed:", error, info);
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-900 p-6">
          <div className="max-w-sm w-full rounded-2xl border border-signal-red dark:border-signal-red bg-white dark:bg-slate-800 shadow-soft p-6 text-center animate-fade-in">
            <div className="mx-auto w-12 h-12 rounded-full bg-signal-red-soft dark:bg-signal-red-soft flex items-center justify-center mb-3">
              <AlertTriangle className="text-signal-red" size={22} />
            </div>
            <h2 className="font-semibold text-slate-800 dark:text-slate-100 mb-1">Something went wrong</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
              This part of Nova Support hit an unexpected error. Your conversation data is safe —
              try reloading this section.
            </p>
            <button
              onClick={this.handleRetry}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-signal-blue hover:bg-signal-blue text-white text-sm font-medium transition-colors"
            >
              <RotateCcw size={14} /> Try again
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

/** Small inline banner (not full-page) for when the browser goes offline. */
export function OfflineBanner() {
  return (
    <div
      role="status"
      className="flex items-center gap-2 px-4 py-2 bg-signal-amber-soft dark:bg-signal-amber-soft border-b border-signal-amber text-signal-amber text-xs font-medium"
    >
      <WifiOff size={13} />
      You're offline — messages will fail to send until your connection is back.
    </div>
  );
}

export default ErrorBoundary;