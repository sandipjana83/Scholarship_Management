import React from 'react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || 'An unexpected UI error occurred.',
    };
  }

  componentDidCatch(error, info) {
    console.error('[UI ErrorBoundary]', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="mx-auto my-12 max-w-lg rounded-lg border border-red-200 bg-red-50 p-6 text-center shadow-sm">
          <h2 className="text-lg font-bold text-red-800">Something went wrong on this page</h2>
          <p className="mt-2 text-sm text-red-700">{this.state.message}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-4 rounded bg-red-700 px-4 py-2 text-xs font-semibold text-white hover:bg-red-800"
          >
            Reload Portal
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
