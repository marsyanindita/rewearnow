import { Heart } from 'lucide-react';
import type { Product } from '../types/rewear';
import { formatRupiah } from '../utils/pricingEngine';
import { ProductImage } from './ProductImage';

interface ProductCardProps {
  product: Product;
  isFavorite: boolean;
  onToggleFavorite: (productId: string) => void;
  onSelectProduct: (product: Product) => void;
}

export function ProductCard({
  product,
  isFavorite,
  onToggleFavorite,
  onSelectProduct,
}: ProductCardProps) {
  const primaryPhoto = product.photos[0];

  return (
    <article className="group bg-white border border-[#E6E4DC] rounded-2xl overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative aspect-[4/3] bg-[#F3F2EC] overflow-hidden">
        <button
          type="button"
          onClick={() => onSelectProduct(product)}
          aria-label={`Lihat detail ${product.name}`}
          className="w-full h-full block focus-visible:outline-2 focus-visible:outline-[#415A3E]"
        >
          <ProductImage
            src={primaryPhoto}
            preset={product.illustrationPreset}
            alt={product.name}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </button>

        <button
          type="button"
          onClick={() => onToggleFavorite(product.id)}
          aria-label={`Simpan ${product.name} ke favorit`}
          aria-pressed={isFavorite}
          className={`absolute top-3 right-3 w-10 h-10 rounded-full flex items-center justify-center border transition-colors ${
            isFavorite
              ? 'bg-[#415A3E] border-[#415A3E] text-white'
              : 'bg-white/95 border-[#E6E4DC] text-[#3B403A] hover:bg-white'
          }`}
        >
          <Heart className="w-4 h-4" fill={isFavorite ? 'currentColor' : 'none'} />
        </button>
      </div>

      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-xs text-[#5C635A]">
            <span className="truncate">
              {product.brand} · {product.category} · {product.subCategory}
            </span>
            <span className="shrink-0 font-medium text-[#415A3E]">
              {product.isDemo ? 'Contoh' : 'Penjual'}
            </span>
          </div>

          <h3 className="text-base font-semibold text-[#1C201B] leading-snug">
            <button
              type="button"
              onClick={() => onSelectProduct(product)}
              className="text-left hover:text-[#415A3E] transition-colors line-clamp-1"
            >
              {product.name}
            </button>
          </h3>

          <p className="text-xs text-[#5C635A] truncate">
            Uk. {product.attributes?.size || 'All Size'} · {product.attributes?.material || '-'}
          </p>
        </div>

        <div className="pt-3 border-t border-[#F0EEE7] flex items-end justify-between gap-3">
          <div>
            <p className="text-xs text-[#5C635A] tabular-nums">
              {product.conditionGrade} · {product.conditionScore}/100
            </p>
            <p className="text-base font-bold text-[#1C201B] tabular-nums mt-0.5">
              {formatRupiah(product.sellingPrice)}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onSelectProduct(product)}
            className="px-4 py-2 rounded-full border border-[#D8D5CB] text-xs font-medium text-[#1C201B] hover:border-[#415A3E] hover:text-[#415A3E] transition-colors whitespace-nowrap shrink-0"
          >
            Lihat Detail
          </button>
        </div>
      </div>
    </article>
  );
}
