import { ArrowLeft, Heart, MessageCircle, ShieldCheck, ShoppingBag, Star } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  fetchBuyerProductMessages,
  fetchProductReviews,
  sendProductMessage,
  submitProductReview,
} from '../services/firestoreService';
import type { Product, ProductMessage, ProductReview } from '../types/rewear';
import { answerProductQuestion, formatRupiah } from '../utils/pricingEngine';
import { ProductImage } from './ProductImage';

interface ProductDetailViewProps {
  product: Product;
  user: User | null;
  isFavorite: boolean;
  inCart: boolean;
  onBack: () => void;
  onAddToCart: (product: Product) => void;
  onBuyNow: (product: Product) => void;
  onToggleFavorite: (productId: string) => void;
  onRequireAuth: () => void;
}

export function ProductDetailView({
  product,
  user,
  isFavorite,
  inCart,
  onBack,
  onAddToCart,
  onBuyNow,
  onToggleFavorite,
  onRequireAuth,
}: ProductDetailViewProps) {
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [messages, setMessages] = useState<ProductMessage[]>([]);
  const [rating, setRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [reviewSaving, setReviewSaving] = useState(false);
  const [questionText, setQuestionText] = useState('');
  const [msgSending, setMsgSending] = useState(false);
  const [instantAnswer, setInstantAnswer] = useState('');
  const [feedback, setFeedback] = useState('');

  const photos = product.photos.length > 0 ? product.photos : [''];

  useEffect(() => {
    setActivePhotoIndex(0);
    setInstantAnswer('');
    setFeedback('');
    let cancelled = false;

    fetchProductReviews(product.id)
      .then((list) => {
        if (!cancelled) setReviews(list);
      })
      .catch(() => {
        if (!cancelled) setReviews([]);
      });

    if (user) {
      fetchBuyerProductMessages(product.id, user.uid)
        .then((list) => {
          if (!cancelled) setMessages(list);
        })
        .catch(() => {
          if (!cancelled) setMessages([]);
        });
    } else {
      setMessages([]);
    }

    return () => {
      cancelled = true;
    };
  }, [product.id, user]);

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onRequireAuth();
      return;
    }
    if (reviewText.trim().length < 2) {
      setFeedback('Tulis ulasan minimal 2 karakter.');
      return;
    }
    setReviewSaving(true);
    setFeedback('');
    try {
      const created = await submitProductReview(product.id, user, rating, reviewText, false);
      setReviews((prev) => [created, ...prev]);
      setReviewText('');
      setRating(5);
      setFeedback('Ulasan berhasil disimpan ke Firestore.');
    } finally {
      setReviewSaving(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (questionText.trim().length < 2) return;
    setInstantAnswer(answerProductQuestion(product, questionText));

    if (!user) {
      setFeedback('Masuk dengan Google jika ingin mengirim pesan langsung ke penjual.');
      return;
    }

    setMsgSending(true);
    setFeedback('');
    try {
      const created = await sendProductMessage(product, user, questionText);
      setMessages((prev) => [created, ...prev]);
      setQuestionText('');
      setFeedback('Pertanyaan dikirim ke penjual melalui Firestore.');
    } finally {
      setMsgSending(false);
    }
  };

  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
      : null;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 space-y-12">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-medium text-[#5C635A] hover:text-[#1C201B] transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Kembali ke Katalog</span>
      </button>

      {/* Main Split PDP */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Gallery Left */}
        <div className="lg:col-span-6 lg:sticky lg:top-24 space-y-3">
          <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-[#F3F2EC] border border-[#E6E4DC]">
            <ProductImage
              src={photos[activePhotoIndex]}
              preset={product.illustrationPreset}
              alt={product.name}
              className="w-full h-full object-cover"
            />
          </div>

          {photos.length > 1 && (
            <div className="grid grid-cols-5 gap-2">
              {photos.map((photo, idx) => (
                <button
                  key={`${product.id}-thumb-${idx}`}
                  type="button"
                  onClick={() => setActivePhotoIndex(idx)}
                  aria-label={`Lihat foto ${idx + 1}`}
                  className={`aspect-square rounded-xl overflow-hidden border-2 transition-colors ${
                    activePhotoIndex === idx ? 'border-[#415A3E]' : 'border-transparent'
                  }`}
                >
                  <ProductImage
                    src={photo}
                    preset={product.illustrationPreset}
                    alt={`${product.name} ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Purchase Module Right */}
        <div className="lg:col-span-6 space-y-6">
          <div className="space-y-2">
            <p className="text-xs text-[#5C635A]">
              {product.brand} · {product.category} · {product.subCategory} ·{' '}
              {product.isDemo ? 'Produk Contoh Kurasi' : 'Unggahan Penjual'}
            </p>
            <h1 className="text-3xl font-bold text-[#1C201B] leading-tight">{product.name}</h1>
            <p className="text-3xl font-bold text-[#1C201B] tabular-nums">
              {formatRupiah(product.sellingPrice)}
            </p>
            <p className="text-xs text-[#5C635A]">
              Penjual: <span className="font-medium text-[#1C201B]">{product.sellerName}</span> ·
              Stok:{' '}
              <span className="font-medium text-[#415A3E]">
                {product.stock > 0 ? 'Tersedia (1 unit preloved)' : 'Terjual'}
              </span>
            </p>
          </div>

          {/* Specs Card */}
          <div className="bg-white border border-[#E6E4DC] rounded-2xl p-5 grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-xs text-[#5C635A]">Ukuran / Spesifikasi</p>
              <p className="font-semibold text-[#1C201B] mt-0.5">
                {product.attributes?.size || 'All Size'}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#5C635A]">Bahan / Material</p>
              <p className="font-semibold text-[#1C201B] mt-0.5">
                {product.attributes?.material || '-'}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#5C635A]">Lama Penggunaan</p>
              <p className="font-semibold text-[#1C201B] mt-0.5">
                {product.usageLabel || `${product.usageMonths} bulan`}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#5C635A]">Harga Beli Awal</p>
              <p className="font-semibold text-[#1C201B] tabular-nums mt-0.5">
                {formatRupiah(product.initialPrice)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#5C635A]">Warna</p>
              <p className="font-semibold text-[#1C201B] mt-0.5">
                {product.attributes?.color || '-'}
              </p>
            </div>
            {avgRating && (
              <div>
                <p className="text-xs text-[#5C635A]">Rating Pembeli</p>
                <p className="font-semibold text-[#1C201B] tabular-nums mt-0.5">
                  {avgRating} / 5 ({reviews.length} ulasan)
                </p>
              </div>
            )}
          </div>

          {/* Price Transparency */}
          <div className="bg-[#F4F6F1] border border-[#DCE2D6] rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#1C201B]">
              <ShieldCheck className="w-4 h-4 text-[#415A3E]" />
              <span>Transparansi Harga ReWear</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
              <div>
                <p className="text-xs text-[#5C635A]">Harga Penjual</p>
                <p className="font-bold text-[#1C201B] tabular-nums mt-0.5">
                  {formatRupiah(product.sellingPrice)}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#5C635A]">Rekomendasi Sistem</p>
                <p className="font-bold text-[#415A3E] tabular-nums mt-0.5">
                  {formatRupiah(product.priceMin)} – {formatRupiah(product.priceMax)}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#5C635A]">Kategori Kondisi</p>
                <p className="font-bold text-[#1C201B] tabular-nums mt-0.5">
                  {product.conditionGrade} ({product.conditionScore}/100)
                </p>
              </div>
            </div>
            <p className="text-xs text-[#5C635A] leading-relaxed">
              Rekomendasi harga merupakan estimasi berdasarkan informasi produk dan kondisi yang
              dianalisis. Hasil tersebut bukan jaminan harga pasar maupun kondisi aktual barang.
            </p>
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <h2 className="text-sm font-semibold text-[#1C201B]">Deskripsi Produk</h2>
            <p className="text-sm text-[#3B403A] leading-relaxed">{product.description}</p>
          </div>

          {/* Action Buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              disabled={product.stock <= 0}
              onClick={() => onBuyNow(product)}
              className="px-6 py-3 rounded-full bg-[#415A3E] text-white text-sm font-medium hover:bg-[#344A31] disabled:opacity-50 transition-colors"
            >
              {product.stock > 0 ? 'Beli Sekarang' : 'Stok Habis'}
            </button>
            <button
              type="button"
              disabled={product.stock <= 0 || inCart}
              onClick={() => onAddToCart(product)}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full border border-[#D8D5CB] bg-white text-sm font-medium text-[#1C201B] hover:border-[#415A3E] disabled:opacity-60 transition-colors"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>{inCart ? 'Sudah di Keranjang' : 'Tambahkan ke Keranjang'}</span>
            </button>
            <button
              type="button"
              onClick={() => onToggleFavorite(product.id)}
              className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full border border-[#D8D5CB] bg-white text-sm font-medium text-[#1C201B] hover:border-[#415A3E] transition-colors"
            >
              <Heart className="w-4 h-4" fill={isFavorite ? '#415A3E' : 'none'} />
              <span>{isFavorite ? 'Tersimpan di Favorit' : 'Tambahkan ke Favorit'}</span>
            </button>
            <a
              href="#tanya-penjual"
              className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full bg-[#F3F2EC] text-sm font-medium text-[#1C201B] hover:bg-[#E7E5DC] transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Hubungi Penjual</span>
            </a>
          </div>
        </div>
      </div>

      {/* Condition Breakdown */}
      <section className="bg-white border border-[#E6E4DC] rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold text-[#1C201B]">
              Rincian Analisis Kondisi ({product.conditionScore}/100)
            </h2>
            <p className="text-sm text-[#5C635A] mt-0.5">{product.conditionNotes}</p>
          </div>
          <span className="text-sm font-semibold text-[#415A3E] shrink-0">
            {product.conditionGrade}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {product.conditionDetails.map((detail) => (
            <div
              key={detail.aspect}
              className="border border-[#ECEAE2] rounded-xl p-4 space-y-1.5 bg-[#FBFBF8]"
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#1C201B]">{detail.aspect}</span>
                <span className="font-mono font-semibold text-[#415A3E] tabular-nums">
                  {detail.score}/100
                </span>
              </div>
              <p className="text-xs text-[#415A3E] font-medium">{detail.severity}</p>
              <p className="text-xs text-[#5C635A] leading-relaxed">{detail.note}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Reviews & Buyer Q&A */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Ulasan Pembeli */}
        <section className="lg:col-span-6 bg-white border border-[#E6E4DC] rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#1C201B]">
              Ulasan Pembeli ({reviews.length})
            </h2>
            {avgRating && (
              <span className="inline-flex items-center gap-1 text-sm font-semibold text-[#1C201B] tabular-nums">
                <Star className="w-4 h-4 text-[#415A3E]" fill="#415A3E" />
                {avgRating}
              </span>
            )}
          </div>

          <form onSubmit={handleSubmitReview} className="space-y-3 pb-4 border-b border-[#F0EEE7]">
            <div className="flex items-center gap-2">
              <label htmlFor="review-rating" className="text-xs font-medium text-[#5C635A]">
                Penilaian:
              </label>
              <select
                id="review-rating"
                value={rating}
                onChange={(e) => setRating(Number(e.target.value))}
                className="px-3 py-1.5 rounded-lg border border-[#E6E4DC] text-xs bg-[#FBFBF8]"
              >
                <option value={5}>5 Bintang — Sangat Puas</option>
                <option value={4}>4 Bintang — Baik</option>
                <option value={3}>3 Bintang — Cukup</option>
                <option value={2}>2 Bintang — Kurang</option>
                <option value={1}>1 Bintang — Tidak Sesuai</option>
              </select>
            </div>
            <textarea
              rows={2}
              value={reviewText}
              onChange={(e) => setReviewText(e.target.value)}
              placeholder="Bagikan pengalaman atau penilaianmu terhadap produk/penjual ini..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6E4DC] bg-[#FBFBF8] text-sm focus:outline-none focus:border-[#415A3E]"
            />
            <button
              type="submit"
              disabled={reviewSaving}
              className="px-5 py-2 rounded-full bg-[#415A3E] text-white text-xs font-medium hover:bg-[#344A31] disabled:opacity-50"
            >
              {reviewSaving ? 'Menyimpan...' : 'Kirim Ulasan'}
            </button>
          </form>

          {reviews.length === 0 ? (
            <p className="text-sm text-[#5C635A]">Belum ada ulasan untuk produk ini.</p>
          ) : (
            <div className="space-y-4">
              {reviews.map((rev) => (
                <div key={rev.id} className="space-y-1 border-b border-[#F5F4EE] pb-3 last:border-0">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#1C201B]">{rev.authorName}</span>
                    <span className="text-[#415A3E] font-medium tabular-nums">
                      {'★'.repeat(rev.rating)} ({rev.rating}/5)
                    </span>
                  </div>
                  <p className="text-sm text-[#3B403A]">{rev.comment}</p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Tanya Penjual */}
        <section
          id="tanya-penjual"
          className="lg:col-span-6 bg-white border border-[#E6E4DC] rounded-2xl p-6 space-y-5"
        >
          <div>
            <h2 className="text-lg font-bold text-[#1C201B]">Tanya Penjual</h2>
            <p className="text-xs text-[#5C635A] mt-0.5">
              Tanyakan detail ukuran, minus, atau pengiriman langsung ke penjual via Firestore.
            </p>
          </div>

          <form onSubmit={handleSendMessage} className="space-y-3">
            <textarea
              rows={2}
              value={questionText}
              onChange={(e) => setQuestionText(e.target.value)}
              placeholder="Contoh: Apakah masih tersedia dan ada minus di bagian kerah?"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6E4DC] bg-[#FBFBF8] text-sm focus:outline-none focus:border-[#415A3E]"
            />
            <button
              type="submit"
              disabled={msgSending}
              className="px-5 py-2 rounded-full bg-[#1C201B] text-white text-xs font-medium hover:bg-[#323830] disabled:opacity-50"
            >
              {msgSending ? 'Mengirim...' : 'Kirim Pertanyaan'}
            </button>
          </form>

          {instantAnswer && (
            <div className="p-3.5 rounded-xl bg-[#F4F6F1] border border-[#DCE2D6] text-xs text-[#1C201B] space-y-1">
              <p className="font-semibold text-[#415A3E]">Ringkasan Cepat Data Produk:</p>
              <p>{instantAnswer}</p>
            </div>
          )}

          {feedback && <p className="text-xs text-[#415A3E] font-medium">{feedback}</p>}

          {messages.length > 0 && (
            <div className="space-y-3 pt-2 border-t border-[#F0EEE7]">
              {messages.map((msg) => (
                <div key={msg.id} className="p-3.5 rounded-xl bg-[#FBFBF8] border border-[#ECEAE2] space-y-2 text-xs">
                  <div>
                    <span className="font-semibold text-[#1C201B]">Pertanyaan Anda: </span>
                    <span className="text-[#3B403A]">{msg.question}</span>
                  </div>
                  {msg.reply ? (
                    <div className="bg-[#F4F6F1] rounded-lg px-3 py-2 text-[#1C201B]">
                      <span className="font-semibold text-[#415A3E]">Balasan Penjual: </span>
                      {msg.reply}
                    </div>
                  ) : (
                    <p className="text-[#5C635A]">Menunggu balasan penjual</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
