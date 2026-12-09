import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { CATEGORIES, GENERATED_IMAGES } from '../data/catalogMeta';
import type { AppRoute, CategoryName, Product } from '../types/rewear';
import { ProductCard } from './ProductCard';
import { ProductImage } from './ProductImage';

interface HomeViewProps {
  products: Product[];
  favorites: Set<string>;
  onToggleFavorite: (productId: string) => void;
  onSelectProduct: (product: Product) => void;
  onSelectCategory: (category: CategoryName) => void;
  onNavigate: (route: AppRoute) => void;
}

const HOW_IT_WORKS = [
  {
    step: '01.',
    title: 'Unggah foto barang preloved',
    desc: 'Tambahkan 1–5 foto dari beberapa sisi atau tautan video singkat agar kondisi barang terlihat jelas.',
  },
  {
    step: '02.',
    title: 'Isi informasi produk',
    desc: 'Lengkapi kategori, merek, harga beli awal, lama penggunaan, dan detail spesifik barang.',
  },
  {
    step: '03.',
    title: 'Sistem menganalisis kondisi barang',
    desc: 'Parameter per kategori menilai kondisi setiap bagian secara transparan dengan skor 0–100.',
  },
  {
    step: '04.',
    title: 'Dapatkan rekomendasi harga jual',
    desc: 'Terima rentang harga yang objektif berdasarkan kondisi, usia pakai, dan kategori barang.',
  },
  {
    step: '05.',
    title: 'Publikasikan produk di marketplace',
    desc: 'Atur harga akhir pilihanmu dan tayangkan produk langsung ke katalog Firestore ReWear.',
  },
  {
    step: '06.',
    title: 'Pembeli bertransaksi & barang dikirim',
    desc: 'Terima pesanan di dashboard penjual, kemas barang, masukkan resi, dan pantau hingga selesai.',
  },
];

export function HomeView({
  products,
  favorites,
  onToggleFavorite,
  onSelectProduct,
  onSelectCategory,
  onNavigate,
}: HomeViewProps) {
  const featured = products.slice(0, 6);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12 space-y-20">
      {/* Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
          <div className="space-y-4">
            <p className="text-xs font-medium text-[#5C635A] tracking-wide">
              Marketplace Fashion &amp; Barang Pakai Preloved
            </p>
            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-[#1C201B] leading-[1.12] [text-wrap:balance]">
              Give Your Clothes a Second Life
            </h1>
            <p className="text-base text-[#5C635A] leading-relaxed max-w-xl">
              ReWear menghadirkan pakaian dan aksesori preloved pilihan yang masih layak pakai dan
              stylish dengan penilaian kondisi transparan. Karena baju bagus tidak harus selalu baru!
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('sell')}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#415A3E] text-white text-sm font-medium hover:bg-[#344A31] transition-colors whitespace-nowrap"
            >
              <span>Mulai Jual Barang</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('catalog')}
              className="inline-flex items-center px-6 py-3 rounded-full border border-[#D8D5CB] bg-white text-sm font-medium text-[#1C201B] hover:border-[#415A3E] hover:text-[#415A3E] transition-colors whitespace-nowrap"
            >
              Jelajahi Produk
            </button>
          </div>

          <div className="pt-6 border-t border-[#E6E4DC] grid grid-cols-3 gap-6">
            <div>
              <p className="text-xl font-bold text-[#1C201B] tabular-nums">0–100</p>
              <p className="text-xs text-[#5C635A] mt-0.5">Skor kondisi objektif</p>
            </div>
            <div>
              <p className="text-xl font-bold text-[#1C201B] tabular-nums">5 Kategori</p>
              <p className="text-xs text-[#5C635A] mt-0.5">Pakaian, Sepatu, Tas, Hijab</p>
            </div>
            <div>
              <p className="text-xl font-bold text-[#1C201B]">Transparan</p>
              <p className="text-xs text-[#5C635A] mt-0.5">Estimasi harga terbuka</p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="relative h-full min-h-[320px] lg:min-h-[420px] rounded-2xl overflow-hidden bg-[#EFECE4] border border-[#E6E4DC]">
            <ProductImage
              src={GENERATED_IMAGES.editorial}
              preset="editorial"
              alt="Koleksi fashion preloved pilihan ReWear"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/35 to-transparent p-6 text-white">
              <p className="text-xs text-white/85">Kurasi Sirkular ReWear</p>
              <p className="text-sm sm:text-base font-semibold mt-0.5">
                Analisis kondisi visual &amp; rekomendasi harga sebelum publikasi produk
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Categories Section */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-[#1C201B]">Kategori Produk ReWear</h2>
            <p className="text-sm text-[#5C635A] mt-1">
              Parameter penilaian kondisi disesuaikan untuk setiap kategori barang.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('catalog')}
            className="text-sm font-medium text-[#415A3E] hover:underline self-start sm:self-auto whitespace-nowrap"
          >
            Lihat semua katalog →
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelectCategory(cat.id)}
              className="text-left bg-white border border-[#E6E4DC] rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-[#415A3E] hover:-translate-y-0.5 transition-all"
            >
              <div className="space-y-1.5">
                <h3 className="text-base font-semibold text-[#1C201B]">{cat.title}</h3>
                <p className="text-xs text-[#5C635A] leading-relaxed">{cat.description}</p>
              </div>
              <p className="text-xs font-medium text-[#415A3E] tabular-nums">
                {cat.subCategories.length} subkategori →
              </p>
            </button>
          ))}
        </div>
      </section>

      {/* Featured Products */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-[#1C201B]">Produk Pilihan &amp; Terbaru</h2>
            <p className="text-sm text-[#5C635A] mt-1">
              Seluruh produk aktif tersinkronisasi langsung dengan Firebase Firestore ReWear.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('catalog')}
            className="text-sm font-medium text-[#415A3E] hover:underline self-start sm:self-auto whitespace-nowrap tabular-nums"
          >
            Jelajahi semua produk ({products.length}) →
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {featured.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              isFavorite={favorites.has(product.id)}
              onToggleFavorite={onToggleFavorite}
              onSelectProduct={onSelectProduct}
            />
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section className="space-y-8">
        <div>
          <h2 className="text-2xl font-bold text-[#1C201B]">Cara Kerja ReWear</h2>
          <p className="text-sm text-[#5C635A] mt-1">
            Enam langkah sederhana untuk mengubah barang preloved layak pakai menjadi transaksi yang
            adil dan transparan.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {HOW_IT_WORKS.map((item) => (
            <div
              key={item.step}
              className="bg-white border border-[#E6E4DC] rounded-2xl p-6 space-y-2"
            >
              <span className="text-xs font-mono font-semibold text-[#415A3E]">{item.step}</span>
              <h3 className="text-base font-semibold text-[#1C201B]">{item.title}</h3>
              <p className="text-sm text-[#5C635A] leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Transparency + Circular Fashion CTA */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 bg-white border border-[#E6E4DC] rounded-2xl p-8 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <h2 className="text-2xl font-bold text-[#1C201B]">
              Rekomendasi Harga yang Dapat Dijelaskan
            </h2>
            <p className="text-sm text-[#5C635A] leading-relaxed">
              Banyak penjual preloved kesulitan menentukan harga karena takut terlalu mahal atau
              terlalu murah. ReWear memadukan skor kondisi aktual (0–100), harga beli awal,
              penyusutan lama pemakaian, kategori barang, dan referensi pembanding.
            </p>
            <ul className="space-y-2.5 text-sm text-[#1C201B]">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#415A3E] mt-0.5 shrink-0" />
                <span>Prioritas utama pada kondisi fisik dan harga beli awal, bukan hanya nama merek.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#415A3E] mt-0.5 shrink-0" />
                <span>Penjual tetap berhak menyesuaikan harga akhir sebelum tayang.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#415A3E] mt-0.5 shrink-0" />
                <span>Calon pembeli melihat perbandingan harga penjual dan estimasi sistem.</span>
              </li>
            </ul>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('about')}
            className="self-start text-sm font-medium text-[#415A3E] hover:underline"
          >
            Pelajari cara kerja teknologi ReWear →
          </button>
        </div>

        <div className="lg:col-span-5 bg-[#415A3E] text-white rounded-2xl p-8 flex flex-col justify-between gap-6">
          <div className="space-y-3">
            <p className="text-xs text-white/80">Ekonomi Sirkular &amp; Sustainable Fashion</p>
            <h2 className="text-2xl font-bold leading-snug">
              Punya pakaian atau aksesori yang jarang dipakai?
            </h2>
            <p className="text-sm text-white/85 leading-relaxed">
              Perpanjang usia pakai barang fesyenmu hari ini. Dapatkan analisis kondisi otomatis,
              rekomendasi harga dalam Rupiah, dan jangkau pembeli yang menghargai kualitas.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onNavigate('sell')}
              className="px-5 py-2.5 rounded-full bg-white text-[#1C201B] text-sm font-medium hover:bg-[#F3F2EC] transition-colors"
            >
              Mulai Jual Barang Sekarang
            </button>
            <button
              type="button"
              onClick={() => onNavigate('catalog')}
              className="px-5 py-2.5 rounded-full border border-white/40 text-white text-sm font-medium hover:bg-white/10 transition-colors"
            >
              Cari Barang Preloved
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
