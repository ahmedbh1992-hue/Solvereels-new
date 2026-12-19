import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'Unexpected error occurred',
    };
  }

  componentDidCatch(error: Error) {
    console.error('ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[100dvh] bg-[#0A0A0C] text-white flex flex-col items-center justify-center p-6 text-center">
          <div className="w-14 h-14 rounded-2xl bg-[#FF3B5C]/15 border border-[#FF3B5C]/30 flex items-center justify-center mb-4">
            <AlertCircle className="w-7 h-7 text-[#FF3B5C]" />
          </div>
          <h1 className="text-xl font-bold mb-2">حدث خطأ غير متوقع / Something went wrong</h1>
          <p className="text-xs text-zinc-400 max-w-md break-words mb-5 font-mono-num">
            {this.state.message}
          </p>
          <button
            onClick={() => window.location.reload()}
            className="h-11 px-5 rounded-xl bg-[#FF3B5C] hover:bg-[#e73050] text-white text-sm font-bold flex items-center gap-2 transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            <span>إعادة التحميل / Reload</span>
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
