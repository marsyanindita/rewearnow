import { Menu, ShoppingBag, User as UserIcon, X } from 'lucide-react';
import { useState } from 'react';
import type { User } from 'firebase/auth';
import type { AppRoute } from '../types/rewear';

interface HeaderProps {
  currentRoute: AppRoute;
  cartCount: number;
  user: User | null;
  onNavigate: (route: AppRoute) => void;
}

export function Header({ currentRoute, cartCount, user, onNavigate }: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinkClass = (active: boolean) =>
    `text-sm transition-colors whitespace-nowrap shrink-0 pb-0.5 border-b-2 ${
      active
        ? 'text-[#1C201B] font-semibold border-[#415A3E]'
        : 'text-[#5C635A] font-medium border-transparent hover:text-[#1C201B]'
    }`;

  const go = (route: AppRoute) => {
    setMobileMenuOpen(false);
    onNavigate(route);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FBFBF8]/95 backdrop-blur-sm border-b border-[#E6E4DC]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        <button
          type="button"
          onClick={() => go('home')}
          className="text-xl font-bold tracking-tight text-[#1C201B] whitespace-nowrap shrink-0"
        >
          ReWear
        </button>

        <nav aria-label="Navigasi utama" className="hidden md:flex items-center gap-6">
          <button
            type="button"
            onClick={() => go('home')}
            className={navLinkClass(currentRoute === 'home')}
          >
            Beranda
          </button>
          <button
            type="button"
            onClick={() => go('catalog')}
            className={navLinkClass(currentRoute === 'catalog' || currentRoute === 'product')}
          >
            Jelajahi Produk
          </button>
          <button
            type="button"
            onClick={() => go('sell')}
            className={navLinkClass(currentRoute === 'sell')}
          >
            Jual Barang
          </button>
          <button
            type="button"
            onClick={() => go('about')}
            className={navLinkClass(currentRoute === 'about')}
          >
            Tentang ReWear
          </button>
          <button
            type="button"
            onClick={() => go('cart')}
            aria-label={`Keranjang (${cartCount})`}
            className={`inline-flex items-center gap-1.5 text-sm whitespace-nowrap shrink-0 pb-0.5 border-b-2 transition-colors ${
              currentRoute === 'cart'
                ? 'text-[#1C201B] font-semibold border-[#415A3E]'
                : 'text-[#5C635A] font-medium border-transparent hover:text-[#1C201B]'
            }`}
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Keranjang</span>
            <span className="tabular-nums">({cartCount})</span>
          </button>
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          {user ? (
            <button
              type="button"
              onClick={() => go('buyer-dashboard')}
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#415A3E] text-white text-xs font-medium hover:bg-[#344A31] transition-colors whitespace-nowrap shrink-0"
            >
              <UserIcon className="w-3.5 h-3.5" />
              <span className="max-w-[130px] truncate">
                {user.displayName || user.email?.split('@')[0] || 'Akun Saya'}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => go('auth')}
              className="hidden sm:inline-flex items-center px-5 py-2 rounded-full bg-[#415A3E] text-white text-xs font-medium hover:bg-[#344A31] transition-colors whitespace-nowrap shrink-0"
            >
              Masuk / Daftar
            </button>
          )}

          <button
            type="button"
            onClick={() => go('cart')}
            aria-label={`Keranjang (${cartCount})`}
            className="md:hidden inline-flex items-center gap-1 px-3 py-2 rounded-full border border-[#E6E4DC] bg-white text-xs font-medium text-[#1C201B]"
          >
            <ShoppingBag className="w-4 h-4" />
            <span className="tabular-nums">{cartCount}</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
            className="md:hidden p-2 rounded-lg text-[#1C201B] hover:bg-[#F3F2EC]"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="md:hidden border-t border-[#E6E4DC] bg-[#FBFBF8] px-4 py-4 space-y-2">
          <button
            type="button"
            onClick={() => go('home')}
            className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-[#1C201B] hover:bg-[#F3F2EC]"
          >
            Beranda
          </button>
          <button
            type="button"
            onClick={() => go('catalog')}
            className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-[#1C201B] hover:bg-[#F3F2EC]"
          >
            Jelajahi Produk
          </button>
          <button
            type="button"
            onClick={() => go('sell')}
            className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-[#1C201B] hover:bg-[#F3F2EC]"
          >
            Jual Barang
          </button>
          <button
            type="button"
            onClick={() => go('about')}
            className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-[#1C201B] hover:bg-[#F3F2EC]"
          >
            Tentang ReWear
          </button>
          <button
            type="button"
            onClick={() => go('buyer-dashboard')}
            className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-[#1C201B] hover:bg-[#F3F2EC]"
          >
            Dashboard Pembeli
          </button>
          <button
            type="button"
            onClick={() => go('seller-dashboard')}
            className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-[#1C201B] hover:bg-[#F3F2EC]"
          >
            Dashboard Penjual
          </button>
          {!user && (
            <button
              type="button"
              onClick={() => go('auth')}
              className="w-full mt-2 px-4 py-2.5 rounded-full bg-[#415A3E] text-white text-sm font-medium"
            >
              Masuk / Daftar dengan Google
            </button>
          )}
        </div>
      )}
    </header>
  );
}
