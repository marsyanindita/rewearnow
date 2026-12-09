import { CheckCircle2, ShoppingBag, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { COURIERS } from '../data/catalogMeta';
import { getUserPrivateInfo, placeOrdersFirestore, saveUserPrivateInfo } from '../services/firestoreService';
import type { AppRoute, CartItem, Order, PaymentMethod, Product, ShippingAddress } from '../types/rewear';
import { computeShippingCost, formatRupiah } from '../utils/pricingEngine';
import { ProductImage } from './ProductImage';

interface CartCheckoutViewProps {
  user: User | null;
  cartItems: CartItem[];
  allProducts: Product[];
  onRemoveItem: (productId: string) => void;
  onOrderSuccess: (orders: Order[]) => void;
  onNavigate: (route: AppRoute) => void;
  onRequireAuth: () => void;
}

export function CartCheckoutView({
  user,
  cartItems,
  allProducts,
  onRemoveItem,
  onOrderSuccess,
  onNavigate,
  onRequireAuth,
}: CartCheckoutViewProps) {
  const [address, setAddress] = useState<ShippingAddress>({
    recipientName: user?.displayName || '',
    phone: '',
    address: '',
    city: 'Jakarta',
    postalCode: '',
  });
  const [courier, setCourier] = useState(COURIERS[0].name);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('QRIS');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmedOrders, setConfirmedOrders] = useState<Order[] | null>(null);

  useEffect(() => {
    if (!user) return;
    getUserPrivateInfo(user.uid)
      .then((info) => {
        if (!info) return;
        setAddress((prev) => ({
          recipientName: prev.recipientName || user.displayName || '',
          phone: info.phone || prev.phone,
          address: info.address || prev.address,
          city: info.city || prev.city || 'Jakarta',
          postalCode: info.postalCode || prev.postalCode,
        }));
      })
      .catch(() => {});
  }, [user]);

  const sellerCount = new Set(cartItems.map((c) => c.sellerUid)).size || 1;
  const subtotal = cartItems.reduce((sum, item) => sum + item.price, 0);
  const shippingCost = cartItems.length > 0 ? computeShippingCost(address.city, courier) * sellerCount : 0;
  const totalAmount = subtotal + shippingCost;

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onRequireAuth();
      return;
    }
    if (cartItems.length === 0) return;
    if (
      address.recipientName.trim().length < 2 ||
      address.phone.trim().length < 6 ||
      address.address.trim().length < 5 ||
      address.city.trim().length < 2 ||
      address.postalCode.trim().length < 4
    ) {
      setErrorMsg('Lengkapi nama penerima, nomor HP, alamat, kota, dan kode pos dengan benar.');
      return;
    }

    setSubmitting(true);
    setErrorMsg('');
    try {
      await saveUserPrivateInfo(user.uid, {
        email: user.email || '',
        phone: address.phone,
        address: address.address,
        city: address.city,
        postalCode: address.postalCode,
      });
      const created = await placeOrdersFirestore(
        user,
        cartItems,
        address,
        paymentMethod,
        courier,
        allProducts
      );
      setConfirmedOrders(created);
      onOrderSuccess(created);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal membuat pesanan.');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedOrders) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-12">
        <div className="bg-white border border-[#E6E4DC] rounded-2xl p-8 space-y-6">
          <div className="flex items-start gap-4">
            <CheckCircle2 className="w-8 h-8 text-[#415A3E] shrink-0" />
            <div className="space-y-1">
              <h1 className="text-2xl font-bold text-[#1C201B]">
                Pesanan Berhasil Dibuat ({confirmedOrders.length} transaksi)
              </h1>
              <p className="text-sm text-[#5C635A]">
                Pesanan Anda telah tersimpan langsung ke Firestore dan diteruskan ke penjual.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {confirmedOrders.map((ord) => (
              <div
                key={ord.id}
                className="p-4 rounded-xl bg-[#FBFBF8] border border-[#E6E4DC] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm"
              >
                <div>
                  <p className="font-mono font-semibold text-[#1C201B]">{ord.orderNumber}</p>
                  <p className="text-xs text-[#5C635A]">
                    Penjual: {ord.sellerName} · {ord.courier} · Metode {ord.paymentMethod} (Simulasi)
                  </p>
                </div>
                <p className="font-bold text-[#1C201B] tabular-nums">
                  {formatRupiah(ord.totalAmount)}
                </p>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onNavigate('buyer-dashboard')}
              className="px-6 py-2.5 rounded-full bg-[#415A3E] text-white text-sm font-medium hover:bg-[#344A31]"
            >
              Pantau di Dashboard Pembeli
            </button>
            <button
              type="button"
              onClick={() => onNavigate('catalog')}
              className="px-6 py-2.5 rounded-full border border-[#D8D5CB] text-sm font-medium text-[#1C201B] hover:border-[#415A3E]"
            >
              Lanjut Belanja
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 sm:pt-10 space-y-8">
      <div className="space-y-1.5">
        <h1 className="text-3xl font-bold text-[#1C201B]">Keranjang Belanja</h1>
        <p className="text-sm text-[#5C635A]">
          Setiap listing preloved tersedia 1 unit unik. Pastikan pilihanmu sebelum menyelesaikan
          pesanan.
        </p>
      </div>

      {cartItems.length === 0 ? (
        <div className="bg-white border border-[#E6E4DC] rounded-2xl p-12 text-center space-y-4">
          <ShoppingBag className="w-10 h-10 text-[#5C635A] mx-auto opacity-60" strokeWidth={1.5} />
          <h2 className="text-lg font-semibold text-[#1C201B]">
            Keranjang belanja Anda masih kosong
          </h2>
          <p className="text-sm text-[#5C635A]">
            Jelajahi katalog fashion preloved untuk menemukan barang pilihan.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('catalog')}
            className="px-6 py-2.5 rounded-full bg-[#415A3E] text-white text-sm font-medium hover:bg-[#344A31]"
          >
            Jelajahi Produk
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Items List */}
          <div className="lg:col-span-7 space-y-4">
            {cartItems.map((item) => (
              <div
                key={item.productId}
                className="bg-white border border-[#E6E4DC] rounded-2xl p-4 flex items-center gap-4"
              >
                <div className="w-24 h-20 rounded-xl overflow-hidden bg-[#F3F2EC] shrink-0">
                  <ProductImage
                    src={item.photo}
                    alt={item.productName}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0 space-y-1">
                  <p className="text-xs text-[#5C635A] truncate">
                    {item.brand} · {item.sellerName}
                  </p>
                  <h3 className="text-sm font-semibold text-[#1C201B] truncate">
                    {item.productName}
                  </h3>
                  <p className="text-xs text-[#5C635A]">
                    Uk. {item.size} · {item.conditionGrade}
                  </p>
                </div>
                <div className="text-right space-y-2 shrink-0">
                  <p className="text-sm font-bold text-[#1C201B] tabular-nums">
                    {formatRupiah(item.price)}
                  </p>
                  <button
                    type="button"
                    aria-label={`Hapus ${item.productName} dari keranjang`}
                    onClick={() => onRemoveItem(item.productId)}
                    className="inline-flex items-center gap-1 text-xs text-red-700 hover:underline"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Hapus</span>
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Checkout Form */}
          <form
            onSubmit={handleCheckout}
            className="lg:col-span-5 bg-white border border-[#E6E4DC] rounded-2xl p-6 space-y-5"
          >
            <h2 className="text-lg font-bold text-[#1C201B]">Pengiriman &amp; Pembayaran</h2>

            <div className="space-y-3 text-sm">
              <div>
                <label className="block text-xs font-medium text-[#5C635A] mb-1">
                  Nama Penerima
                </label>
                <input
                  type="text"
                  required
                  value={address.recipientName}
                  onChange={(e) => setAddress({ ...address, recipientName: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E6E4DC] bg-[#FBFBF8]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5C635A] mb-1">
                  Nomor HP / WhatsApp
                </label>
                <input
                  type="tel"
                  required
                  placeholder="0812..."
                  value={address.phone}
                  onChange={(e) => setAddress({ ...address, phone: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E6E4DC] bg-[#FBFBF8]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5C635A] mb-1">
                  Alamat Lengkap
                </label>
                <textarea
                  rows={2}
                  required
                  placeholder="Nama jalan, nomor rumah, RT/RW, kecamatan..."
                  value={address.address}
                  onChange={(e) => setAddress({ ...address, address: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E6E4DC] bg-[#FBFBF8]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#5C635A] mb-1">Kota</label>
                  <input
                    type="text"
                    required
                    value={address.city}
                    onChange={(e) => setAddress({ ...address, city: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#E6E4DC] bg-[#FBFBF8]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5C635A] mb-1">Kode Pos</label>
                  <input
                    type="text"
                    required
                    value={address.postalCode}
                    onChange={(e) => setAddress({ ...address, postalCode: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#E6E4DC] bg-[#FBFBF8]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#5C635A] mb-1">
                  Kurir Pengiriman (Simulasi)
                </label>
                <select
                  value={courier}
                  onChange={(e) => setCourier(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E6E4DC] bg-white"
                >
                  {COURIERS.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name} ({c.eta})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <p className="text-xs font-medium text-[#5C635A] mb-1.5">
                  Metode Pembayaran (Mode Simulasi)
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {(['QRIS', 'COD'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setPaymentMethod(m)}
                      className={`py-2 rounded-xl border text-xs font-medium transition-colors ${
                        paymentMethod === m
                          ? 'border-[#415A3E] bg-[#415A3E] text-white'
                          : 'border-[#E6E4DC] bg-[#FBFBF8] text-[#1C201B]'
                      }`}
                    >
                      {m === 'QRIS' ? 'QRIS Instan' : 'COD (Bayar di Tempat)'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-[#F0EEE7] space-y-2 text-sm">
              <div className="flex justify-between text-[#5C635A]">
                <span>Subtotal Produk ({cartItems.length})</span>
                <span className="tabular-nums">{formatRupiah(subtotal)}</span>
              </div>
              <div className="flex justify-between text-[#5C635A]">
                <span>Ongkos Kirim ({sellerCount} paket)</span>
                <span className="tabular-nums">{formatRupiah(shippingCost)}</span>
              </div>
              <div className="flex justify-between font-bold text-[#1C201B] text-base pt-2 border-t border-[#F0EEE7]">
                <span>Total Bayar</span>
                <span className="tabular-nums">{formatRupiah(totalAmount)}</span>
              </div>
            </div>

            {errorMsg && <p className="text-xs text-red-700 font-medium">{errorMsg}</p>}

            {!user ? (
              <button
                type="button"
                onClick={onRequireAuth}
                className="w-full py-3 rounded-full bg-[#415A3E] text-white text-sm font-medium hover:bg-[#344A31]"
              >
                Masuk dengan Google untuk Checkout
              </button>
            ) : (
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-full bg-[#415A3E] text-white text-sm font-medium hover:bg-[#344A31] disabled:opacity-50"
              >
                {submitting ? 'Memproses Pesanan...' : 'Buat Pesanan Sekarang'}
              </button>
            )}
          </form>
        </div>
      )}
    </div>
  );
}
