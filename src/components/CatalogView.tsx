import { RefreshCw, Search } from 'lucide-react';
import { BRAND_OPTIONS, CATEGORIES, SIZE_OPTIONS } from '../data/catalogMeta';
import type { CategoryName, Product } from '../types/rewear';
import { filterAndSortProducts, type CatalogFilterState } from '../utils/pricingEngine';
import { ProductCard } from './ProductCard';

interface CatalogViewProps {
  products: Product[];
  loading: boolean;
  filters: CatalogFilterState;
  favorites: Set<string>;
  onChangeFilters: (next: CatalogFilterState) => void;
  onReload: () => void;
  onToggleFavorite: (productId: string) => void;
  onSelectProduct: (product: Product) => void;
}

const CONDITION_GRADES = [
  'Sangat Istimewa',
  'Sangat Baik',
  'Baik',
  'Cukup',
  'Kurang Baik',
];

export function CatalogView({
  products,
  loading,
  filters,
  favorites,
  onChangeFilters,
  onReload,
  onToggleFavorite,
  onSelectProduct,
}: CatalogViewProps) {
  const filtered = filterAndSortProducts(products, filters);

  const resetFilters = () => {
    onChangeFilters({
      search: '',
      category: 'Semua',
      brand: 'Semua',
      size: 'Semua',
      conditionGrade: 'Semua',
      maxPrice: null,
      source: 'all',
      sort: 'newest',
    });
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 sm:pt-10 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="text-3xl font-bold tracking-tight text-[#1C201B]">
            Temukan Fashion dan Barang Preloved Favoritmu
          </h1>
          <p className="text-sm text-[#5C635A] max-w-2xl">
            Katalog aktif terhubung langsung ke basis data Firebase Firestore ReWear. Produk bertanda
            “Penjual” adalah unggahan pengguna, sedangkan “Contoh” adalah katalog kurasi awal.
          </p>
        </div>

        <button
          type="button"
          onClick={onReload}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full border border-[#D8D5CB] bg-white text-xs font-medium text-[#1C201B] hover:border-[#415A3E] hover:text-[#415A3E] transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Muat Ulang Katalog</span>
        </button>
      </div>

      {/* Category Filter Buttons */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => onChangeFilters({ ...filters, category: 'Semua' })}
          className={`px-4 py-2 rounded-full text-xs font-medium transition-colors whitespace-nowrap ${
            filters.category === 'Semua'
              ? 'bg-[#415A3E] text-white'
              : 'bg-white border border-[#E6E4DC] text-[#1C201B] hover:border-[#415A3E]'
          }`}
        >
          Semua
        </button>
        {CATEGORIES.map((cat) => {
          const active = filters.category === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => onChangeFilters({ ...filters, category: cat.id as CategoryName })}
              className={`px-4 py-2 rounded-full text-xs font-medium transition-colors whitespace-nowrap tabular-nums ${
                active
                  ? 'bg-[#415A3E] text-white'
                  : 'bg-white border border-[#E6E4DC] text-[#1C201B] hover:border-[#415A3E]'
              }`}
            >
              {cat.title} ({cat.subCategories.length})
            </button>
          );
        })}
      </div>

      {/* Search & Filter Panel */}
      <div className="bg-white border border-[#E6E4DC] rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="relative">
          <Search className="w-4 h-4 text-[#5C635A] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            aria-label="Cari produk preloved"
            placeholder="Cari kaos, sneakers, tote bag, pashmina, atau merek..."
            value={filters.search}
            onChange={(e) => onChangeFilters({ ...filters, search: e.target.value })}
            className="w-full pl-11 pr-4 py-2.5 rounded-xl border border-[#E6E4DC] bg-[#FBFBF8] text-sm text-[#1C201B] placeholder:text-[#7D837B] focus:outline-none focus:border-[#415A3E]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <select
            aria-label="Filter merek"
            value={filters.brand}
            onChange={(e) => onChangeFilters({ ...filters, brand: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl border border-[#E6E4DC] bg-white text-xs text-[#1C201B] focus:outline-none focus:border-[#415A3E]"
          >
            <option value="Semua">Semua Merek</option>
            {BRAND_OPTIONS.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter ukuran"
            value={filters.size}
            onChange={(e) => onChangeFilters({ ...filters, size: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl border border-[#E6E4DC] bg-white text-xs text-[#1C201B] focus:outline-none focus:border-[#415A3E]"
          >
            <option value="Semua">Semua Ukuran</option>
            {SIZE_OPTIONS.map((s) => (
              <option key={s} value={s}>
                Uk. {s}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter kondisi"
            value={filters.conditionGrade}
            onChange={(e) => onChangeFilters({ ...filters, conditionGrade: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl border border-[#E6E4DC] bg-white text-xs text-[#1C201B] focus:outline-none focus:border-[#415A3E]"
          >
            <option value="Semua">Semua Kondisi</option>
            {CONDITION_GRADES.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>

          <input
            type="number"
            min={0}
            step={10000}
            aria-label="Filter harga maksimal"
            placeholder="Harga maks (Rp)"
            value={filters.maxPrice ?? ''}
            onChange={(e) =>
              onChangeFilters({
                ...filters,
                maxPrice: e.target.value ? Number(e.target.value) : null,
              })
            }
            className="px-3.5 py-2.5 rounded-xl border border-[#E6E4DC] bg-white text-xs text-[#1C201B] placeholder:text-[#7D837B] focus:outline-none focus:border-[#415A3E] tabular-nums"
          />

          <select
            aria-label="Urutkan produk"
            value={filters.sort}
            onChange={(e) =>
              onChangeFilters({
                ...filters,
                sort: e.target.value as CatalogFilterState['sort'],
              })
            }
            className="px-3.5 py-2.5 rounded-xl border border-[#E6E4DC] bg-white text-xs text-[#1C201B] focus:outline-none focus:border-[#415A3E]"
          >
            <option value="newest">Urutkan: Terbaru</option>
            <option value="price_asc">Harga Terendah</option>
            <option value="price_desc">Harga Tertinggi</option>
            <option value="score_desc">Skor Kondisi Tertinggi</option>
          </select>
        </div>

        <div className="pt-2 border-t border-[#F0EEE7] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-[#5C635A]">Sumber Produk:</span>
            <button
              type="button"
              onClick={() => onChangeFilters({ ...filters, source: 'all' })}
              className={`px-3 py-1 rounded-full font-medium transition-colors ${
                filters.source === 'all'
                  ? 'bg-[#E9ECE6] text-[#1C201B]'
                  : 'text-[#5C635A] hover:text-[#1C201B]'
              }`}
            >
              Semua
            </button>
            <button
              type="button"
              onClick={() => onChangeFilters({ ...filters, source: 'seller' })}
              className={`px-3 py-1 rounded-full font-medium transition-colors ${
                filters.source === 'seller'
                  ? 'bg-[#E9ECE6] text-[#1C201B]'
                  : 'text-[#5C635A] hover:text-[#1C201B]'
              }`}
            >
              Unggahan Penjual
            </button>
            <button
              type="button"
              onClick={() => onChangeFilters({ ...filters, source: 'demo' })}
              className={`px-3 py-1 rounded-full font-medium transition-colors ${
                filters.source === 'demo'
                  ? 'bg-[#E9ECE6] text-[#1C201B]'
                  : 'text-[#5C635A] hover:text-[#1C201B]'
              }`}
            >
              Produk Contoh
            </button>
          </div>

          <div className="flex items-center gap-4 text-xs">
            <span className="text-[#5C635A] tabular-nums">
              Menampilkan {filtered.length} produk
            </span>
            <button
              type="button"
              onClick={resetFilters}
              className="font-medium text-[#415A3E] hover:underline"
            >
              Reset Filter
            </button>
          </div>
        </div>
      </div>

      {/* Product Grid */}
      {loading && products.length === 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="bg-white border border-[#E6E4DC] rounded-2xl h-80 animate-pulse"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-[#E6E4DC] rounded-2xl p-12 text-center space-y-3">
          <h2 className="text-lg font-semibold text-[#1C201B]">
            Tidak ada produk yang sesuai filter
          </h2>
          <p className="text-sm text-[#5C635A]">
            Coba ubah kata kunci pencarian atau reset filter kategori untuk melihat semua barang preloved.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="px-5 py-2 rounded-full bg-[#415A3E] text-white text-xs font-medium hover:bg-[#344A31]"
          >
            Reset Filter
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              isFavorite={favorites.has(product.id)}
              onToggleFavorite={onToggleFavorite}
              onSelectProduct={onSelectProduct}
            />
          ))}
        </div>
      )}
    </div>
  );
}
