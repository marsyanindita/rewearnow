import { LogOut, Package, Store } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  cancelOrderBuyer,
  confirmOrderReceivedBuyer,
  fetchBuyerOrders,
  getUserPrivateInfo,
  saveUserPrivateInfo,
} from '../services/firestoreService';
import type { AppRoute, Order, Product } from '../types/rewear';
import { formatRupiah } from '../utils/pricingEngine';
import { ProductCard } from './ProductCard';

interface BuyerDashboardViewProps {
  user: User | null;
  products: Product[];
  favorites: Set<string>;
  onToggleFavorite: (productId: string) => void;
  onSelectProduct: (product: Product) => void;
  onNavigate: (route: AppRoute) => void;
  onSignIn: () => void;
  onSignOut: () => void;
}

const STATUS_LABELS: Record<Order['status'], string> = {
  menunggu_konfirmasi: 'Menunggu Konfirmasi Penjual',
  dikemas: 'Sedang Dikemas',
  dikirim: 'Dalam Pengiriman',
  selesai: 'Selesai Diterima',
  dibatalkan: 'Dibatalkan',
};

export function BuyerDashboardView({
  user,
  products,
  favorites,
  onToggleFavorite,
  onSelectProduct,
  onNavigate,
  onSignIn,
  onSignOut,
}: BuyerDashboardViewProps) {
  const [tab, setTab] = useState<'orders' | 'favorites' | 'profile'>('orders');
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('Jakarta');
  const [postalCode, setPostalCode] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!user) return;
    setLoadingOrders(true);
    fetchBuyerOrders(user.uid)
      .then(setOrders)
      .finally(() => setLoadingOrders(false));

    getUserPrivateInfo(user.uid)
      .then((info) => {
        if (!info) return;
        setPhone(info.phone);
        setAddress(info.address);
        setCity(info.city || 'Jakarta');
        setPostalCode(info.postalCode);
      })
      .catch(() => {});
  }, [user]);

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-6 pt-16 text-center space-y-4">
        <h1 className="text-2xl font-bold text-[#1C201B]">
          Masuk untuk Mengakses Dashboard Pembeli
        </h1>
        <p className="text-sm text-[#5C635A]">
          Pantau pesanan, lacak status pengiriman, simpan barang favorit, dan kelola alamat
          pengiriman Anda.
        </p>
        <button
          type="button"
          onClick={onSignIn}
          className="px-6 py-3 rounded-full bg-[#415A3E] text-white text-sm font-medium hover:bg-[#344A31]"
        >
          Masuk dengan Google
        </button>
      </div>
    );
  }

  const favoriteProducts = products.filter((p) => favorites.has(p.id));

  const handleConfirmReceived = async (orderId: string) => {
    await confirmOrderReceivedBuyer(orderId);
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId ? { ...o, status: 'selesai', paymentStatus: 'completed' } : o
      )
    );
  };

  const handleCancelOrder = async (orderId: string) => {
    await cancelOrderBuyer(orderId);
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: 'dibatalkan' } : o))
    );
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setNotice('');
    try {
      await saveUserPrivateInfo(user.uid, {
        email: user.email || '',
        phone,
        address,
        city,
        postalCode,
      });
      setNotice('Alamat pengiriman tersimpan aman di Firestore.');
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 sm:pt-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#E6E4DC]">
        <div>
          <p className="text-xs text-[#5C635A]">Dashboard Pembeli · {user.email}</p>
          <h1 className="text-3xl font-bold text-[#1C201B] mt-0.5">
            Halo, {user.displayName || 'Pembeli ReWear'}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('seller-dashboard')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[#D8D5CB] bg-white text-xs font-medium text-[#1C201B] hover:border-[#415A3E]"
          >
            <Store className="w-3.5 h-3.5" />
            <span>Buka Dashboard Penjual</span>
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#E6E4DC] bg-[#F3F2EC] text-xs font-medium text-[#1C201B] hover:bg-[#E7E5DC]"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Keluar</span>
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab('orders')}
          className={`px-4 py-2 rounded-full text-xs font-medium tabular-nums ${
            tab === 'orders' ? 'bg-[#415A3E] text-white' : 'bg-white border border-[#E6E4DC]'
          }`}
        >
          Pesanan Saya ({orders.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('favorites')}
          className={`px-4 py-2 rounded-full text-xs font-medium tabular-nums ${
            tab === 'favorites' ? 'bg-[#415A3E] text-white' : 'bg-white border border-[#E6E4DC]'
          }`}
        >
          Produk Favorit ({favoriteProducts.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('profile')}
          className={`px-4 py-2 rounded-full text-xs font-medium ${
            tab === 'profile' ? 'bg-[#415A3E] text-white' : 'bg-white border border-[#E6E4DC]'
          }`}
        >
          Alamat Pengiriman
        </button>
      </div>

      {tab === 'orders' && (
        <div className="space-y-4">
          {loadingOrders ? (
            <div className="h-40 rounded-2xl bg-white border border-[#E6E4DC] animate-pulse" />
          ) : orders.length === 0 ? (
            <div className="bg-white border border-[#E6E4DC] rounded-2xl p-10 text-center space-y-3">
              <Package className="w-8 h-8 mx-auto text-[#5C635A] opacity-60" />
              <h2 className="text-base font-semibold text-[#1C201B]">Belum ada pesanan</h2>
              <p className="text-sm text-[#5C635A]">
                Temukan fashion preloved pilihan di katalog untuk mulai bertransaksi.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('catalog')}
                className="px-5 py-2 rounded-full bg-[#415A3E] text-white text-xs font-medium"
              >
                Jelajahi Produk
              </button>
            </div>
          ) : (
            orders.map((order) => (
              <div
                key={order.id}
                className="bg-white border border-[#E6E4DC] rounded-2xl p-6 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#F0EEE7]">
                  <div>
                    <p className="font-mono text-sm font-bold text-[#1C201B]">
                      {order.orderNumber}
                    </p>
                    <p className="text-xs text-[#5C635A]">
                      Penjual: {order.sellerName} · {order.courier}{' '}
                      {order.trackingNumber ? `· Resi: ${order.trackingNumber}` : ''}
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-[#415A3E]">
                    {STATUS_LABELS[order.status]}
                  </span>
                </div>

                <div className="space-y-2">
                  {order.items.map((it) => (
                    <div key={it.productId} className="flex justify-between text-sm">
                      <span className="text-[#1C201B]">
                        {it.name} (Uk. {it.size})
                      </span>
                      <span className="font-medium tabular-nums">{formatRupiah(it.price)}</span>
                    </div>
                  ))}
                </div>

                <div className="pt-3 border-t border-[#F0EEE7] flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm font-bold text-[#1C201B] tabular-nums">
                    Total: {formatRupiah(order.totalAmount)} ({order.paymentMethod})
                  </p>

                  <div className="flex gap-2">
                    {order.status === 'menunggu_konfirmasi' && (
                      <button
                        type="button"
                        onClick={() => handleCancelOrder(order.id)}
                        className="px-4 py-2 rounded-full border border-red-200 text-xs font-medium text-red-700 hover:bg-red-50"
                      >
                        Batalkan Pesanan
                      </button>
                    )}
                    {(order.status === 'dikemas' || order.status === 'dikirim') && (
                      <button
                        type="button"
                        onClick={() => handleConfirmReceived(order.id)}
                        className="px-4 py-2 rounded-full bg-[#415A3E] text-white text-xs font-medium hover:bg-[#344A31]"
                      >
                        Konfirmasi Barang Diterima
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'favorites' && (
        <div>
          {favoriteProducts.length === 0 ? (
            <div className="bg-white border border-[#E6E4DC] rounded-2xl p-10 text-center space-y-3">
              <h2 className="text-base font-semibold text-[#1C201B]">Belum ada produk favorit</h2>
              <p className="text-sm text-[#5C635A]">
                Klik ikon hati pada produk di katalog untuk menyimpannya di sini.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {favoriteProducts.map((p) => (
                <ProductCard
                  key={p.id}
                  product={p}
                  isFavorite={true}
                  onToggleFavorite={onToggleFavorite}
                  onSelectProduct={onSelectProduct}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'profile' && (
        <form
          onSubmit={handleSaveProfile}
          className="max-w-xl bg-white border border-[#E6E4DC] rounded-2xl p-6 space-y-4 text-sm"
        >
          <h2 className="text-lg font-bold text-[#1C201B]">Alamat Pengiriman Tersimpan</h2>
          <div>
            <label className="block text-xs font-medium text-[#5C635A] mb-1">Nomor HP</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-[#E6E4DC] bg-[#FBFBF8]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#5C635A] mb-1">Alamat Lengkap</label>
            <textarea
              rows={3}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-[#E6E4DC] bg-[#FBFBF8]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#5C635A] mb-1">Kota</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-[#E6E4DC] bg-[#FBFBF8]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5C635A] mb-1">Kode Pos</label>
              <input
                type="text"
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-[#E6E4DC] bg-[#FBFBF8]"
              />
            </div>
          </div>
          {notice && <p className="text-xs font-medium text-[#415A3E]">{notice}</p>}
          <button
            type="submit"
            disabled={savingProfile}
            className="px-6 py-2.5 rounded-full bg-[#415A3E] text-white text-xs font-medium hover:bg-[#344A31]"
          >
            {savingProfile ? 'Menyimpan...' : 'Simpan Alamat'}
          </button>
        </form>
      )}
    </div>
  );
}
