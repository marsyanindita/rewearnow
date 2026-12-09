import { LogIn } from 'lucide-react';

interface AuthViewProps {
  loading: boolean;
  error: string;
  onGoogleSignIn: () => void;
}

export function AuthView({ loading, error, onGoogleSignIn }: AuthViewProps) {
  return (
    <div className="max-w-lg mx-auto px-4 sm:px-6 pt-16 pb-12">
      <div className="bg-white border border-[#E6E4DC] rounded-2xl p-8 space-y-6 text-center">
        <div className="space-y-2">
          <p className="text-xs font-medium text-[#5C635A]">Akun ReWear</p>
          <h1 className="text-2xl font-bold text-[#1C201B]">Masuk atau Daftar ke ReWear</h1>
          <p className="text-sm text-[#5C635A] leading-relaxed">
            Satu akun Google dapat digunakan sebagai Pembeli maupun Penjual secara bersamaan.
          </p>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={onGoogleSignIn}
          className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-3 rounded-full bg-[#415A3E] text-white text-sm font-medium hover:bg-[#344A31] disabled:opacity-50 transition-colors"
        >
          <LogIn className="w-4 h-4" />
          <span>{loading ? 'Menghubungkan...' : 'Masuk / Daftar dengan Google'}</span>
        </button>

        {error && <p className="text-xs text-red-700 font-medium">{error}</p>}

        <p className="text-xs text-[#5C635A] leading-relaxed">
          Autentikasi diamankan oleh Firebase Google Sign-In. Produk yang Anda publikasikan otomatis
          tersinkronisasi ke katalog Firestore seluruh pembeli.
        </p>
      </div>
    </div>
  );
}
