import React from 'react';
import { AlertTriangle, RefreshCw, ArrowLeft } from 'lucide-react';

/**
 * Robust React ErrorBoundary to prevent full-app unmounts and blank white screens.
 * Renders an elegant fallback card with retry and recovery actions.
 */
export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('[ErrorBoundary caught error]:', error, errorInfo);
    this.setState({ errorInfo });
    if (typeof this.props.onError === 'function') {
      this.props.onError(error, errorInfo);
    }
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null, errorInfo: null });
    if (typeof this.props.onReset === 'function') {
      this.props.onReset();
    }
  };

  render() {
    if (this.state.hasError) {
      if (typeof this.props.fallback === 'function') {
        return this.props.fallback({
          error: this.state.error,
          reset: this.handleReset,
        });
      }

      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="w-full min-h-[380px] p-6 flex items-center justify-center">
          <div className="w-full max-w-lg p-6 sm:p-7 rounded-3xl bg-white dark:bg-[#0c1e30] border border-amber-200 dark:border-amber-900/60 shadow-[0_10px_35px_rgba(0,0,0,0.08)] flex flex-col items-center text-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 flex items-center justify-center shadow-inner">
              <AlertTriangle size={28} />
            </div>

            <div>
              <h3 className="m-0 text-lg font-bold text-slate-900 dark:text-white">
                {this.props.fallbackTitle || 'Unable to display this section'}
              </h3>
              <p className="m-0 mt-1.5 text-xs text-slate-500 dark:text-slate-400 leading-relaxed max-w-md">
                An unexpected display error occurred while rendering this component. You can reload this section or return to the previous screen.
              </p>
            </div>

            {this.state.error && (
              <div className="w-full p-3 rounded-xl bg-slate-50 dark:bg-[#081524] border border-slate-200 dark:border-slate-800 text-left overflow-auto max-h-28 text-[11px] font-mono text-rose-600 dark:text-rose-400">
                {this.state.error.toString()}
              </div>
            )}

            <div className="flex items-center gap-3 mt-2 w-full sm:w-auto">
              {this.props.onBack && (
                <button
                  type="button"
                  onClick={this.props.onBack}
                  className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                >
                  <ArrowLeft size={14} />
                  <span>Go Back</span>
                </button>
              )}

              <button
                type="button"
                onClick={this.handleReset}
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-[#0876ff] hover:bg-[#0664db] shadow-md transition-all cursor-pointer"
              >
                <RefreshCw size={14} />
                <span>Retry Section</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
