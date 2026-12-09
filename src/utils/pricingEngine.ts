import { CATEGORIES, COURIERS } from '../data/catalogMeta';
import type { CategoryName, ConditionDetail, ConditionGrade, Product } from '../types/rewear';

export function formatRupiah(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `Rp${safe.toLocaleString('id-ID')}`;
}

export function getConditionGrade(score: number): ConditionGrade {
  if (score >= 90) return 'Sangat Istimewa';
  if (score >= 80) return 'Sangat Baik';
  if (score >= 68) return 'Baik';
  if (score >= 52) return 'Cukup';
  return 'Kurang Baik';
}

export interface ConditionAnalysisInput {
  name: string;
  category: CategoryName;
  usageMonths: number;
  wearLevel: 'jarang' | 'normal' | 'sering';
  hasMinorFlaw: boolean;
  flawNote?: string;
}

export interface ConditionAnalysisResult {
  conditionScore: number;
  conditionGrade: ConditionGrade;
  conditionDetails: ConditionDetail[];
  conditionNotes: string;
  analysisMode: 'rule_simulation';
}

export function analyzePrelovedCondition(input: ConditionAnalysisInput): ConditionAnalysisResult {
  const meta = CATEGORIES.find((c) => c.id === input.category) ?? CATEGORIES[0];
  const months = Math.max(0, Math.min(120, Number(input.usageMonths) || 0));

  let base = 96;
  if (input.wearLevel === 'normal') base -= 6;
  if (input.wearLevel === 'sering') base -= 13;
  base -= Math.min(16, Math.round(months * 0.65));
  if (input.hasMinorFlaw) base -= 7;

  const conditionScore = Math.max(42, Math.min(98, base));
  const conditionGrade = getConditionGrade(conditionScore);

  const conditionDetails: ConditionDetail[] = meta.conditionAspects.map((aspect, idx) => {
    const offset = idx === 0 && input.hasMinorFlaw ? -6 : idx % 2 === 0 ? 2 : -1;
    const aspectScore = Math.max(40, Math.min(98, conditionScore + offset));
    const severity =
      aspectScore >= 90
        ? 'Mulus / Seperti baru'
        : aspectScore >= 78
          ? 'Samar / Minim'
          : aspectScore >= 65
            ? 'Pemakaian wajar'
            : 'Perlu perhatian';
    const note =
      idx === 0 && input.hasMinorFlaw && input.flawNote?.trim()
        ? input.flawNote.trim()
        : `${aspect} dalam kondisi ${severity.toLowerCase()} setelah pemakaian ${months} bulan.`;
    return { aspect, severity, score: aspectScore, note };
  });

  const conditionNotes =
    input.hasMinorFlaw && input.flawNote?.trim()
      ? `Hasil analisis simulasi berbasis aturan untuk ${input.name || input.category} (${conditionScore}/100): ${input.flawNote.trim()}`
      : `Hasil evaluasi simulasi berbasis aturan untuk ${input.name || input.category} (${input.category}) menunjukkan kondisi ${conditionGrade} (${conditionScore}/100) berdasarkan parameter kategori dan usia pemakaian ${months} bulan.`;

  return {
    conditionScore,
    conditionGrade,
    conditionDetails,
    conditionNotes,
    analysisMode: 'rule_simulation',
  };
}

export interface PriceRecommendationInput {
  initialPrice: number;
  conditionScore: number;
  usageMonths: number;
  category: CategoryName;
  brand: string;
}

export interface PriceRecommendationResult {
  priceMin: number;
  priceMax: number;
  priceSuggested: number;
  priceExplanation: string;
}

const PREMIUM_BRANDS = new Set([
  'Nike',
  'Adidas',
  "Levi's",
  'Coach',
  'Charles & Keith',
  'Buttonscarves',
  'Zara',
  'New Balance',
  'Casio',
]);

function roundToThousand(value: number): number {
  return Math.max(5000, Math.round(value / 1000) * 1000);
}

export function recommendPrelovedPrice(
  input: PriceRecommendationInput
): PriceRecommendationResult {
  const initial = Math.max(10000, Number(input.initialPrice) || 100000);
  const score = Math.max(30, Math.min(100, Number(input.conditionScore) || 80));
  const months = Math.max(0, Math.min(120, Number(input.usageMonths) || 0));

  const conditionMultiplier = 0.25 + (score / 100) * 0.42;
  const ageDecay = Math.max(0.68, 1 - Math.min(24, months) * 0.012);
  const categoryRetention: Record<CategoryName, number> = {
    Tas: 1.08,
    Sepatu: 1.02,
    Pakaian: 0.94,
    Hijab: 0.96,
    Lainnya: 1.0,
  };
  const brandFactor = PREMIUM_BRANDS.has(input.brand) ? 1.08 : 0.97;

  const rawSuggested =
    initial *
    conditionMultiplier *
    ageDecay *
    (categoryRetention[input.category] ?? 1.0) *
    brandFactor;

  const capped = Math.min(initial * 0.85, Math.max(10000, rawSuggested));
  const priceSuggested = roundToThousand(capped);
  const priceMin = roundToThousand(priceSuggested * 0.88);
  const priceMax = Math.max(priceMin + 5000, roundToThousand(priceSuggested * 1.12));

  return {
    priceMin,
    priceMax,
    priceSuggested,
    priceExplanation:
      'Harga direkomendasikan berdasarkan kondisi barang, harga beli awal, lama penggunaan, merek, dan referensi harga pembanding kategori.',
  };
}

export interface CatalogFilterState {
  search: string;
  category: CategoryName | 'Semua';
  brand: string;
  size: string;
  conditionGrade: string;
  maxPrice: number | null;
  source: 'all' | 'seller' | 'demo';
  sort: 'newest' | 'price_asc' | 'price_desc' | 'score_desc';
}

export function filterAndSortProducts(
  products: Product[],
  filters: CatalogFilterState
): Product[] {
  const q = filters.search.trim().toLowerCase();

  const filtered = products.filter((p) => {
    if (p.status !== 'published') return false;
    if (filters.category !== 'Semua' && p.category !== filters.category) return false;
    if (filters.brand !== 'Semua' && p.brand !== filters.brand) return false;
    if (filters.size !== 'Semua' && p.attributes?.size !== filters.size) return false;
    if (filters.conditionGrade !== 'Semua' && p.conditionGrade !== filters.conditionGrade) {
      return false;
    }
    if (filters.maxPrice !== null && filters.maxPrice > 0 && p.sellingPrice > filters.maxPrice) {
      return false;
    }
    if (filters.source === 'seller' && p.isDemo) return false;
    if (filters.source === 'demo' && !p.isDemo) return false;
    if (q) {
      const haystack = `${p.name} ${p.brand} ${p.category} ${p.subCategory} ${p.description} ${p.attributes?.material ?? ''}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });

  return [...filtered].sort((a, b) => {
    if (filters.sort === 'price_asc') return a.sellingPrice - b.sellingPrice;
    if (filters.sort === 'price_desc') return b.sellingPrice - a.sellingPrice;
    if (filters.sort === 'score_desc') return b.conditionScore - a.conditionScore;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}

export function computeShippingCost(city: string, courierName: string): number {
  const courier = COURIERS.find((c) => c.name === courierName) ?? COURIERS[0];
  const normalized = city.trim().toLowerCase();
  const isJabodetabek = ['jakarta', 'bogor', 'depok', 'tangerang', 'bekasi', 'bandung'].some((k) =>
    normalized.includes(k)
  );
  return isJabodetabek ? courier.baseCost : courier.baseCost + 9000;
}

export function answerProductQuestion(product: Product, question: string): string {
  const q = question.toLowerCase();
  if (q.includes('ukur') || q.includes('size')) {
    return `Berdasarkan data listing, ukuran barang ini adalah ${product.attributes.size || 'All Size'} dengan material ${product.attributes.material || '-'}.`;
  }
  if (q.includes('harga') || q.includes('nego') || q.includes('murah')) {
    return `Harga jual saat ini ${formatRupiah(product.sellingPrice)} (estimasi sistem ${formatRupiah(product.priceMin)} – ${formatRupiah(product.priceMax)} berdasarkan skor kondisi ${product.conditionScore}/100).`;
  }
  if (q.includes('minus') || q.includes('cacat') || q.includes('kondisi') || q.includes('noda')) {
    return `${product.conditionGrade} (${product.conditionScore}/100): ${product.conditionNotes}`;
  }
  return `Produk ${product.name} (${product.brand}) dipakai selama ${product.usageLabel || `${product.usageMonths} bulan`}, kondisi ${product.conditionGrade} (${product.conditionScore}/100), tersedia 1 unit.`;
}
