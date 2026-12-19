import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'Terjadi gangguan tak terduga pada aplikasi.',
    };
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    let displayMsg = this.state.message;
    try {
      const parsed = JSON.parse(this.state.message) as { error?: string };
      if (parsed.error) displayMsg = parsed.error;
    } catch {
      // Plain text message
    }

    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[#F6F8FB] dark:bg-[#081224] text-[#111B2B] dark:text-[#EDF2F9]">
        <div className="max-w-md w-full bg-white dark:bg-[#0E1C36] border border-[#CFD8E5] dark:border-[#23385B] rounded-xl p-6 text-center">
          <div className="w-12 h-12 rounded-lg bg-[#FDE0E1] dark:bg-[#3E1216] text-[#C0262D] mx-auto flex items-center justify-center mb-4">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-bold mb-2">Halaman Mengalami Gangguan</h2>
          <p className="text-sm text-[#4B5B71] dark:text-[#9DB0CA] mb-5 break-words">{displayMsg}</p>
          <button
            onClick={() => window.location.reload()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#102A54] text-white text-sm font-semibold hover:bg-[#1C3F78] transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            Muat Ulang Halaman
          </button>
        </div>
      </div>
    );
  }
}
