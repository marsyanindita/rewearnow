import type { AppRoute } from '../types/rewear';

interface FooterProps {
  onNavigate: (route: AppRoute) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="border-t border-[#E6E4DC] bg-[#F6F5EF] mt-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
          <div className="space-y-3">
            <span className="text-lg font-bold tracking-tight text-[#1C201B]">ReWear</span>
            <p className="text-sm text-[#5C635A] leading-relaxed max-w-sm">
              Give Your Clothes a Second Life. Platform marketplace fashion dan barang pakai preloved
              dengan analisis kondisi serta rekomendasi harga yang transparan dan objektif.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-[#1C201B] mb-3">Jelajahi</h4>
            <ul className="space-y-2 text-sm text-[#5C635A]">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('catalog')}
                  className="hover:text-[#1C201B] transition-colors"
                >
                  Katalog Produk
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('sell')}
                  className="hover:text-[#1C201B] transition-colors"
                >
                  Mulai Jual Barang
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('about')}
                  className="hover:text-[#1C201B] transition-colors"
                >
                  Tentang ReWear
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-[#1C201B] mb-3">Akun &amp; Transaksi</h4>
            <ul className="space-y-2 text-sm text-[#5C635A]">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('buyer-dashboard')}
                  className="hover:text-[#1C201B] transition-colors"
                >
                  Dashboard Pembeli
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('seller-dashboard')}
                  className="hover:text-[#1C201B] transition-colors"
                >
                  Dashboard Penjual
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('cart')}
                  className="hover:text-[#1C201B] transition-colors"
                >
                  Keranjang Belanja
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-[#E6E4DC] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#5C635A]">
          <p>© 2026 ReWear. Mendukung ekonomi sirkular dan sustainable fashion.</p>
          <p>
            Data tersinkronisasi langsung melalui Firebase Firestore. Pembayaran QRIS/COD dan pelacakan
            pengiriman berjalan dalam mode simulasi.
          </p>
        </div>
      </div>
    </footer>
  );
}
