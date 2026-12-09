import { Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { COURIERS } from '../data/catalogMeta';
import {
  deleteSellerProduct,
  fetchSellerMessages,
  fetchSellerOrders,
  fetchSellerProducts,
  replyProductMessage,
  updateOrderStatusSeller,
  updateSellerProduct,
} from '../services/firestoreService';
import type { AppRoute, Order, Product, ProductMessage } from '../types/rewear';
import { formatRupiah } from '../utils/pricingEngine';
import { ProductImage } from './ProductImage';

interface SellerDashboardViewProps {
  user: User | null;
  onProductsChanged: () => void;
  onNavigate: (route: AppRoute) => void;
  onSignIn: () => void;
}

export function SellerDashboardView({
  user,
  onProductsChanged,
  onNavigate,
  onSignIn,
}: SellerDashboardViewProps) {
  const [tab, setTab] = useState<'products' | 'orders' | 'messages'>('products');
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [messages, setMessages] = useState<ProductMessage[]>([]);
  const [loading, setLoading] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editPrice, setEditPrice] = useState<number>(0);
  const [resiMap, setResiMap] = useState<Record<string, string>>({});
  const [courierMap, setCourierMap] = useState<Record<string, string>>({});
  const [replyMap, setReplyMap] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState('');

  const loadAll = async (uid: string) => {
    setLoading(true);
    try {
      const [prods, ords, msgs] = await Promise.all([
        fetchSellerProducts(uid),
        fetchSellerOrders(uid),
        fetchSellerMessages(uid),
      ]);
      setProducts(prods);
      setOrders(ords);
      setMessages(msgs);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user) return;
    void loadAll(user.uid);
  }, [user]);

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-6 pt-16 text-center space-y-4">
        <h1 className="text-2xl font-bold text-[#1C201B]">
          Masuk untuk Mengakses Dashboard Penjual
        </h1>
        <p className="text-sm text-[#5C635A]">
          Kelola seluruh produk preloved yang Anda publikasikan dan proses pesanan masuk di satu
          tempat.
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

  const activeCount = products.filter((p) => p.status === 'published').length;
  const soldCount = products.filter((p) => p.status === 'sold').length;
  const openMsgCount = messages.filter((m) => m.status === 'open').length;

  const handleSavePrice = async (productId: string) => {
    if (!editPrice || editPrice < 1000) return;
    await updateSellerProduct(productId, { sellingPrice: editPrice });
    setProducts((prev) =>
      prev.map((p) => (p.id === productId ? { ...p, sellingPrice: editPrice } : p))
    );
    setEditingId(null);
    setFeedback('Harga produk diperbarui di Firestore.');
    onProductsChanged();
  };

  const handleToggleArchive = async (product: Product) => {
    const nextStatus = product.status === 'archived' ? 'published' : 'archived';
    await updateSellerProduct(product.id, { status: nextStatus });
    setProducts((prev) =>
      prev.map((p) => (p.id === product.id ? { ...p, status: nextStatus } : p))
    );
    onProductsChanged();
  };

  const handleDeleteProduct = async (productId: string) => {
    await deleteSellerProduct(productId);
    setProducts((prev) => prev.filter((p) => p.id !== productId));
    setFeedback('Listing dihapus dari Firestore.');
    onProductsChanged();
  };

  const handleUpdateOrder = async (order: Order, nextStatus: 'dikemas' | 'dikirim') => {
    const courier = courierMap[order.id] || order.courier;
    const tracking = resiMap[order.id] ?? order.trackingNumber;
    if (nextStatus === 'dikirim' && tracking.trim().length < 4) {
      setFeedback('Masukkan nomor resi simulasi minimal 4 karakter sebelum mengirim pesanan.');
      return;
    }
    await updateOrderStatusSeller(order.id, nextStatus, courier, tracking);
    setOrders((prev) =>
      prev.map((o) =>
        o.id === order.id ? { ...o, status: nextStatus, courier, trackingNumber: tracking } : o
      )
    );
    setFeedback(`Status pesanan ${order.orderNumber} diperbarui ke "${nextStatus}".`);
  };

  const handleReplyMessage = async (msgId: string) => {
    const reply = (replyMap[msgId] || '').trim();
    if (reply.length < 2) return;
    await replyProductMessage(msgId, reply);
    setMessages((prev) =>
      prev.map((m) => (m.id === msgId ? { ...m, reply, status: 'replied' } : m))
    );
    setFeedback('Balasan pesan terkirim ke pembeli.');
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 sm:pt-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs text-[#5C635A]">Dashboard Penjual · {user.displayName}</p>
          <h1 className="text-3xl font-bold text-[#1C201B] mt-0.5">Kelola Toko Preloved Anda</h1>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('buyer-dashboard')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#D8D5CB] bg-white text-xs font-medium text-[#1C201B]"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Dashboard Pembeli</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('sell')}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#415A3E] text-white text-xs font-medium hover:bg-[#344A31]"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Jual Barang Baru</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E6E4DC] rounded-2xl p-5">
          <p className="text-xs text-[#5C635A]">Produk Tayang</p>
          <p className="text-2xl font-bold text-[#1C201B] tabular-nums mt-1">{activeCount}</p>
        </div>
        <div className="bg-white border border-[#E6E4DC] rounded-2xl p-5">
          <p className="text-xs text-[#5C635A]">Produk Terjual</p>
          <p className="text-2xl font-bold text-[#415A3E] tabular-nums mt-1">{soldCount}</p>
        </div>
        <div className="bg-white border border-[#E6E4DC] rounded-2xl p-5">
          <p className="text-xs text-[#5C635A]">Pesanan Masuk</p>
          <p className="text-2xl font-bold text-[#1C201B] tabular-nums mt-1">{orders.length}</p>
        </div>
        <div className="bg-white border border-[#E6E4DC] rounded-2xl p-5">
          <p className="text-xs text-[#5C635A]">Pesan Belum Dibalas</p>
          <p className="text-2xl font-bold text-[#1C201B] tabular-nums mt-1">{openMsgCount}</p>
        </div>
      </div>

      {feedback && (
        <div className="p-3.5 rounded-xl bg-[#F4F6F1] border border-[#DCE2D6] text-xs font-medium text-[#415A3E]">
          {feedback}
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab('products')}
          className={`px-4 py-2 rounded-full text-xs font-medium tabular-nums ${
            tab === 'products' ? 'bg-[#415A3E] text-white' : 'bg-white border border-[#E6E4DC]'
          }`}
        >
          Produk Saya ({products.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('orders')}
          className={`px-4 py-2 rounded-full text-xs font-medium tabular-nums ${
            tab === 'orders' ? 'bg-[#415A3E] text-white' : 'bg-white border border-[#E6E4DC]'
          }`}
        >
          Pesanan Masuk ({orders.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('messages')}
          className={`px-4 py-2 rounded-full text-xs font-medium tabular-nums ${
            tab === 'messages' ? 'bg-[#415A3E] text-white' : 'bg-white border border-[#E6E4DC]'
          }`}
        >
          Pesan Pembeli ({messages.length})
        </button>
      </div>

      {loading ? (
        <div className="h-44 rounded-2xl bg-white border border-[#E6E4DC] animate-pulse" />
      ) : tab === 'products' ? (
        products.length === 0 ? (
          <div className="bg-white border border-[#E6E4DC] rounded-2xl p-10 text-center space-y-3">
            <h2 className="text-base font-semibold text-[#1C201B]">
              Anda belum mempublikasikan barang preloved
            </h2>
            <p className="text-sm text-[#5C635A]">
              Unggah foto barang preloved Anda untuk mendapatkan analisis kondisi dan rekomendasi harga.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('sell')}
              className="px-5 py-2.5 rounded-full bg-[#415A3E] text-white text-xs font-medium"
            >
              Mulai Jual Barang
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {products.map((p) => (
              <div
                key={p.id}
                className="bg-white border border-[#E6E4DC] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4"
              >
                <div className="w-24 h-20 rounded-xl overflow-hidden bg-[#F3F2EC] shrink-0">
                  <ProductImage
                    src={p.photos[0]}
                    preset={p.illustrationPreset}
                    alt={p.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0 space-y-1">
                  <p className="text-xs text-[#5C635A]">
                    {p.brand} · {p.category} · Status:{' '}
                    <span className="font-semibold text-[#415A3E]">{p.status}</span>
                  </p>
                  <h3 className="text-base font-semibold text-[#1C201B] truncate">{p.name}</h3>
                  <p className="text-xs text-[#5C635A] tabular-nums">
                    Skor {p.conditionScore}/100 ({p.conditionGrade})
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {editingId === p.id ? (
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        step={1000}
                        value={editPrice}
                        onChange={(e) => setEditPrice(Number(e.target.value))}
                        className="w-32 px-3 py-1.5 rounded-lg border border-[#D8D5CB] text-xs font-semibold tabular-nums"
                      />
                      <button
                        type="button"
                        onClick={() => handleSavePrice(p.id)}
                        className="px-3 py-1.5 rounded-full bg-[#415A3E] text-white text-xs font-medium"
                      >
                        Simpan
                      </button>
                    </div>
                  ) : (
                    <>
                      <span className="text-sm font-bold text-[#1C201B] tabular-nums mr-2">
                        {formatRupiah(p.sellingPrice)}
                      </span>
                      {p.status !== 'sold' && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(p.id);
                              setEditPrice(p.sellingPrice);
                            }}
                            className="px-3 py-1.5 rounded-full border border-[#D8D5CB] text-xs font-medium text-[#1C201B]"
                          >
                            Ubah Harga
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleArchive(p)}
                            className="px-3 py-1.5 rounded-full border border-[#D8D5CB] text-xs font-medium text-[#1C201B]"
                          >
                            {p.status === 'archived' ? 'Tayangkan' : 'Arsipkan'}
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        aria-label={`Hapus ${p.name}`}
                        onClick={() => handleDeleteProduct(p.id)}
                        className="p-2 rounded-full border border-red-200 text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )
      ) : tab === 'orders' ? (
        orders.length === 0 ? (
          <div className="bg-white border border-[#E6E4DC] rounded-2xl p-10 text-center text-sm text-[#5C635A]">
            Belum ada pesanan masuk untuk toko Anda.
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <div
                key={order.id}
                className="bg-white border border-[#E6E4DC] rounded-2xl p-6 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#F0EEE7]">
                  <div>
                    <p className="font-mono text-sm font-bold text-[#1C201B]">
                      {order.orderNumber}
                    </p>
                    <p className="text-xs text-[#5C635A]">
                      Pembeli: {order.buyerName} · Tujuan: {order.shippingAddress.city}
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-[#415A3E]">{order.status}</span>
                </div>

                <div className="text-sm space-y-1">
                  {order.items.map((it) => (
                    <div key={it.productId} className="flex justify-between">
                      <span>{it.name}</span>
                      <span className="tabular-nums font-medium">{formatRupiah(it.price)}</span>
                    </div>
                  ))}
                  <p className="text-xs text-[#5C635A] pt-1">
                    Alamat: {order.shippingAddress.address}, {order.shippingAddress.city}{' '}
                    {order.shippingAddress.postalCode} ({order.shippingAddress.phone})
                  </p>
                </div>

                {order.status !== 'selesai' && order.status !== 'dibatalkan' && (
                  <div className="pt-3 border-t border-[#F0EEE7] flex flex-wrap items-center gap-3">
                    <select
                      value={courierMap[order.id] ?? order.courier}
                      onChange={(e) =>
                        setCourierMap((prev) => ({ ...prev, [order.id]: e.target.value }))
                      }
                      className="px-3 py-2 rounded-xl border border-[#E6E4DC] text-xs bg-white"
                    >
                      {COURIERS.map((c) => (
                        <option key={c.name} value={c.name}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      placeholder="Nomor Resi Simulasi"
                      value={resiMap[order.id] ?? order.trackingNumber}
                      onChange={(e) =>
                        setResiMap((prev) => ({ ...prev, [order.id]: e.target.value }))
                      }
                      className="px-3 py-2 rounded-xl border border-[#E6E4DC] text-xs bg-[#FBFBF8]"
                    />
                    {order.status === 'menunggu_konfirmasi' && (
                      <button
                        type="button"
                        onClick={() => handleUpdateOrder(order, 'dikemas')}
                        className="px-4 py-2 rounded-full border border-[#415A3E] text-[#415A3E] text-xs font-medium"
                      >
                        Proses &amp; Kemas
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleUpdateOrder(order, 'dikirim')}
                      className="px-4 py-2 rounded-full bg-[#415A3E] text-white text-xs font-medium"
                    >
                      Kirim Barang
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )
      ) : messages.length === 0 ? (
        <div className="bg-white border border-[#E6E4DC] rounded-2xl p-10 text-center text-sm text-[#5C635A]">
          Belum ada pertanyaan masuk dari calon pembeli.
        </div>
      ) : (
        <div className="space-y-4">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className="bg-white border border-[#E6E4DC] rounded-2xl p-5 space-y-3 text-sm"
            >
              <div className="flex justify-between text-xs text-[#5C635A]">
                <span>
                  Produk: <strong className="text-[#1C201B]">{msg.productName}</strong> · Dari:{' '}
                  {msg.buyerName}
                </span>
                <span className="font-medium text-[#415A3E]">
                  {msg.status === 'replied' ? 'Sudah Dibalas' : 'Perlu Balasan'}
                </span>
              </div>
              <p className="text-[#1C201B]">“{msg.question}”</p>
              {msg.reply ? (
                <p className="text-xs text-[#415A3E] bg-[#F4F6F1] p-3 rounded-xl">
                  Balasan Anda: {msg.reply}
                </p>
              ) : (
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Tulis balasan ke pembeli..."
                    value={replyMap[msg.id] ?? ''}
                    onChange={(e) =>
                      setReplyMap((prev) => ({ ...prev, [msg.id]: e.target.value }))
                    }
                    className="flex-1 px-3.5 py-2 rounded-xl border border-[#E6E4DC] bg-[#FBFBF8] text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => handleReplyMessage(msg.id)}
                    className="px-4 py-2 rounded-full bg-[#415A3E] text-white text-xs font-medium"
                  >
                    Balas
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
