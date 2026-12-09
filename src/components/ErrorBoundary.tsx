import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Terjadi kesalahan aplikasi.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FBFBF8] flex items-center justify-center px-6 py-12">
          <div className="max-w-lg w-full bg-white border border-[#E6E4DC] rounded-2xl p-8 space-y-4">
            <h1 className="text-xl font-bold text-[#1C201B]">Terjadi Kendala Koneksi atau Izin Data</h1>
            <p className="text-sm text-[#5C635A] leading-relaxed">
              Aplikasi mengalami kendala saat memproses permintaan ke Firebase Firestore. Silakan muat ulang halaman atau coba masuk kembali.
            </p>
            <pre className="text-xs font-mono bg-[#F3F2EC] p-3 rounded-lg overflow-auto max-h-40 text-[#3B403A]">
              {this.state.message}
            </pre>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-full bg-[#415A3E] text-white text-sm font-medium hover:bg-[#344A31] transition-colors"
            >
              Muat Ulang Halaman
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
