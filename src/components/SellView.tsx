import { ArrowLeft, ArrowRight, CheckCircle2, ImagePlus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { User } from 'firebase/auth';
import {
  BRAND_OPTIONS,
  CATEGORIES,
  ILLUSTRATION_PRESETS,
  MATERIAL_OPTIONS,
  SIZE_OPTIONS,
} from '../data/catalogMeta';
import { createSellerProduct } from '../services/firestoreService';
import type { CategoryName, Product } from '../types/rewear';
import { compressImageFile } from '../utils/imageCompress';
import {
  analyzePrelovedCondition,
  formatRupiah,
  recommendPrelovedPrice,
  type ConditionAnalysisResult,
  type PriceRecommendationResult,
} from '../utils/pricingEngine';
import { ProductImage } from './ProductImage';

interface SellViewProps {
  user: User | null;
  onPublished: (product: Product) => void;
  onRequireAuth: () => void;
}

export function SellView({ user, onPublished, onRequireAuth }: SellViewProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [photos, setPhotos] = useState<string[]>([]);
  const [preset, setPreset] = useState<string>('kemeja');
  const [category, setCategory] = useState<CategoryName>('Pakaian');
  const [subCategory, setSubCategory] = useState<string>(CATEGORIES[0].subCategories[0]);
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('Uniqlo');
  const [customBrand, setCustomBrand] = useState('');
  const [size, setSize] = useState('M');
  const [color, setColor] = useState('');
  const [material, setMaterial] = useState('Katun Oxford');
  const [initialPrice, setInitialPrice] = useState<number>(350000);
  const [usageMonths, setUsageMonths] = useState<number>(6);
  const [wearLevel, setWearLevel] = useState<'jarang' | 'normal' | 'sering'>('jarang');
  const [hasMinorFlaw, setHasMinorFlaw] = useState(false);
  const [flawNote, setFlawNote] = useState('');
  const [description, setDescription] = useState('');
  const [videoUrl, setVideoUrl] = useState('');

  const [analysis, setAnalysis] = useState<ConditionAnalysisResult | null>(null);
  const [pricing, setPricing] = useState<PriceRecommendationResult | null>(null);
  const [sellingPrice, setSellingPrice] = useState<number>(175000);
  const [errorMsg, setErrorMsg] = useState('');
  const [publishing, setPublishing] = useState(false);

  const currentCatMeta = CATEGORIES.find((c) => c.id === category) ?? CATEGORIES[0];
  const resolvedBrand = brand === 'Merek Lainnya' && customBrand.trim() ? customBrand.trim() : brand;
  const selectedPresetObj =
    ILLUSTRATION_PRESETS.find((p) => p.id === preset) ?? ILLUSTRATION_PRESETS[0];

  const handleCategoryChange = (nextCat: CategoryName) => {
    setCategory(nextCat);
    const meta = CATEGORIES.find((c) => c.id === nextCat) ?? CATEGORIES[0];
    setSubCategory(meta.subCategories[0]);
    if (nextCat === 'Sepatu') {
      setPreset('sepatu');
      setSize('41');
      setMaterial('Kulit Asli & Suede');
    } else if (nextCat === 'Tas') {
      setPreset('tas');
      setSize('Sedang');
      setMaterial('Kanvas & Kulit Asli');
    } else if (nextCat === 'Hijab') {
      setPreset('hijab');
      setSize('180 x 75 cm');
      setMaterial('Modal / Kaos');
    } else {
      setPreset('kemeja');
      setSize('M');
      setMaterial('Katun Oxford');
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    setErrorMsg('');
    try {
      const compressed = await Promise.all(
        files.slice(0, Math.max(0, 5 - photos.length)).map((f) => compressImageFile(f))
      );
      setPhotos((prev) => [...prev, ...compressed].slice(0, 5));
    } catch {
      setErrorMsg('Sebagian foto gagal diproses. Gunakan format JPG atau PNG.');
    }
  };

  const handleRunAnalysis = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setErrorMsg('Isi nama produk minimal 2 karakter.');
      return;
    }
    if (!initialPrice || initialPrice < 10000) {
      setErrorMsg('Masukkan harga beli awal minimal Rp10.000.');
      return;
    }
    setErrorMsg('');

    const cond = analyzePrelovedCondition({
      name: name.trim(),
      category,
      usageMonths,
      wearLevel,
      hasMinorFlaw,
      flawNote,
    });
    const rec = recommendPrelovedPrice({
      initialPrice,
      conditionScore: cond.conditionScore,
      usageMonths,
      category,
      brand: resolvedBrand,
    });
    setAnalysis(cond);
    setPricing(rec);
    setSellingPrice(rec.priceSuggested);
    setStep(2);
  };

  const handlePublish = async () => {
    if (!user) {
      onRequireAuth();
      return;
    }
    if (!analysis || !pricing) return;
    if (!sellingPrice || sellingPrice < 1000) {
      setErrorMsg('Harga jual minimal Rp1.000.');
      return;
    }

    setPublishing(true);
    setErrorMsg('');
    try {
      const finalPhotos = photos.length > 0 ? photos : [selectedPresetObj.url];
      const created = await createSellerProduct(
        {
          name: name.trim(),
          category,
          subCategory,
          brand: resolvedBrand,
          photos: finalPhotos,
          videoUrl: videoUrl.trim(),
          illustrationPreset: preset,
          initialPrice,
          usageMonths,
          usageLabel: `${usageMonths} bulan (${wearLevel === 'jarang' ? 'pemakaian ringan' : wearLevel === 'normal' ? 'pemakaian wajar' : 'pemakaian rutin'})`,
          description:
            description.trim() ||
            `${name.trim()} (${resolvedBrand}) kondisi ${analysis.conditionGrade} (${analysis.conditionScore}/100).`,
          attributes: {
            size,
            color: color.trim() || 'Netral',
            material,
          },
          conditionScore: analysis.conditionScore,
          conditionGrade: analysis.conditionGrade,
          conditionDetails: analysis.conditionDetails,
          conditionNotes: analysis.conditionNotes,
          analysisMode: analysis.analysisMode,
          priceMin: pricing.priceMin,
          priceMax: pricing.priceMax,
          priceSuggested: pricing.priceSuggested,
          sellingPrice,
          priceExplanation: pricing.priceExplanation,
        },
        user
      );
      onPublished(created);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal mempublikasikan produk.');
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-8 sm:pt-10 space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight text-[#1C201B]">
          Punya barang preloved? Yuk, jual di ReWear
        </h1>
        <p className="text-sm text-[#5C635A]">
          Ubah barang yang tidak lagi digunakan menjadi peluang baru. Publikasikan langsung ke
          katalog Firestore ReWear.
        </p>
      </div>

      {/* Step Indicator */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { num: 1, label: '01. Foto & Info Produk' },
          { num: 2, label: '02. Analisis Kondisi' },
          { num: 3, label: '03. Rekomendasi Harga & Publikasi' },
        ].map((item) => (
          <button
            key={item.num}
            type="button"
            disabled={item.num > 1 && !analysis}
            onClick={() => {
              if (item.num === 1 || analysis) setStep(item.num as 1 | 2 | 3);
            }}
            className={`px-4 py-2 rounded-full text-xs font-medium transition-colors whitespace-nowrap ${
              step === item.num
                ? 'bg-[#415A3E] text-white'
                : 'bg-[#EFECE4] text-[#5C635A] hover:text-[#1C201B] disabled:opacity-50'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {step === 1 && (
        <form onSubmit={handleRunAnalysis} className="space-y-6">
          {/* A. Photos & Illustration */}
          <section className="bg-white border border-[#E6E4DC] rounded-2xl p-6 space-y-5">
            <div>
              <h2 className="text-lg font-bold text-[#1C201B]">
                A. Unggah Foto Barang (Maks. 5 Foto)
              </h2>
              <p className="text-xs text-[#5C635A] mt-1">
                Mendukung JPG dan PNG. Foto otomatis dikompresi agar langsung tersimpan aman di
                Firestore tanpa backend server.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {photos.length < 5 && (
                <label className="w-36 h-32 rounded-2xl border-2 border-dashed border-[#D8D5CB] bg-[#FBFBF8] hover:border-[#415A3E] cursor-pointer flex flex-col items-center justify-center gap-1.5 text-xs text-[#5C635A] transition-colors">
                  <ImagePlus className="w-5 h-5" />
                  <span className="font-medium text-[#1C201B]">Tambah Foto</span>
                  <span className="tabular-nums">{photos.length}/5 terunggah</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handlePhotoUpload}
                    className="sr-only"
                  />
                </label>
              )}

              {photos.map((src, idx) => (
                <div
                  key={`upload-${idx}`}
                  className="relative w-32 h-32 rounded-2xl overflow-hidden border border-[#E6E4DC]"
                >
                  <img src={src} alt={`Unggahan ${idx + 1}`} className="w-full h-full object-cover" />
                  <button
                    type="button"
                    aria-label={`Hapus foto ${idx + 1}`}
                    onClick={() => setPhotos((prev) => prev.filter((_, i) => i !== idx))}
                    className="absolute top-1.5 right-1.5 w-7 h-7 rounded-full bg-white/95 text-red-700 flex items-center justify-center shadow-sm"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <div className="pt-4 border-t border-[#F0EEE7] space-y-3">
              <p className="text-xs font-medium text-[#5C635A]">
                Atau pilih ilustrasi katalog cadangan:
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5">
                {ILLUSTRATION_PRESETS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setPreset(item.id)}
                    className={`rounded-xl overflow-hidden border-2 text-left transition-colors ${
                      preset === item.id ? 'border-[#415A3E]' : 'border-[#E6E4DC]'
                    }`}
                  >
                    <div className="aspect-[4/3] bg-[#F3F2EC]">
                      <ProductImage
                        src={item.url}
                        alt={item.label}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <p className="px-2 py-1.5 text-[11px] font-medium text-[#1C201B] truncate">
                      {item.label}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* B. Category */}
          <section className="bg-white border border-[#E6E4DC] rounded-2xl p-6 space-y-4">
            <h2 className="text-lg font-bold text-[#1C201B]">B. Pilih Kategori Barang</h2>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleCategoryChange(cat.id)}
                  className={`py-2.5 px-3 rounded-xl border text-xs font-medium transition-colors ${
                    category === cat.id
                      ? 'bg-[#415A3E] border-[#415A3E] text-white'
                      : 'bg-[#FBFBF8] border-[#E6E4DC] text-[#1C201B] hover:border-[#415A3E]'
                  }`}
                >
                  {cat.title}
                </button>
              ))}
            </div>
          </section>

          {/* C. Product Details */}
          <section className="bg-white border border-[#E6E4DC] rounded-2xl p-6 space-y-5">
            <h2 className="text-lg font-bold text-[#1C201B]">C. Informasi &amp; Riwayat Pemakaian</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div className="sm:col-span-2">
                <label htmlFor="sell-name" className="block text-xs font-medium text-[#5C635A] mb-1">
                  Nama Produk Preloved *
                </label>
                <input
                  id="sell-name"
                  type="text"
                  required
                  placeholder="Contoh: Uniqlo Oversized Oxford Shirt"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6E4DC] bg-[#FBFBF8]"
                />
              </div>

              <div>
                <label htmlFor="sell-subcat" className="block text-xs font-medium text-[#5C635A] mb-1">
                  Subkategori
                </label>
                <select
                  id="sell-subcat"
                  value={subCategory}
                  onChange={(e) => setSubCategory(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6E4DC] bg-white"
                >
                  {currentCatMeta.subCategories.map((sub) => (
                    <option key={sub} value={sub}>
                      {sub}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="sell-brand" className="block text-xs font-medium text-[#5C635A] mb-1">
                  Merek
                </label>
                <select
                  id="sell-brand"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6E4DC] bg-white"
                >
                  {BRAND_OPTIONS.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>

              {brand === 'Merek Lainnya' && (
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#5C635A] mb-1">
                    Nama Merek Kustom
                  </label>
                  <input
                    type="text"
                    placeholder="Tulis nama merek..."
                    value={customBrand}
                    onChange={(e) => setCustomBrand(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6E4DC] bg-[#FBFBF8]"
                  />
                </div>
              )}

              <div>
                <label htmlFor="sell-size" className="block text-xs font-medium text-[#5C635A] mb-1">
                  Ukuran
                </label>
                <select
                  id="sell-size"
                  value={size}
                  onChange={(e) => setSize(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6E4DC] bg-white"
                >
                  {SIZE_OPTIONS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="sell-material" className="block text-xs font-medium text-[#5C635A] mb-1">
                  Bahan / Material
                </label>
                <select
                  id="sell-material"
                  value={material}
                  onChange={(e) => setMaterial(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6E4DC] bg-white"
                >
                  {MATERIAL_OPTIONS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="sell-color" className="block text-xs font-medium text-[#5C635A] mb-1">
                  Warna
                </label>
                <input
                  id="sell-color"
                  type="text"
                  placeholder="Contoh: Sage Cream"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6E4DC] bg-[#FBFBF8]"
                />
              </div>

              <div>
                <label htmlFor="sell-initial-price" className="block text-xs font-medium text-[#5C635A] mb-1">
                  Harga Beli Awal (Rp) *
                </label>
                <input
                  id="sell-initial-price"
                  type="number"
                  min={10000}
                  step={5000}
                  required
                  value={initialPrice}
                  onChange={(e) => setInitialPrice(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6E4DC] bg-[#FBFBF8] tabular-nums"
                />
              </div>

              <div>
                <label htmlFor="sell-usage" className="block text-xs font-medium text-[#5C635A] mb-1">
                  Lama Penggunaan (Bulan)
                </label>
                <input
                  id="sell-usage"
                  type="number"
                  min={0}
                  max={120}
                  value={usageMonths}
                  onChange={(e) => setUsageMonths(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6E4DC] bg-[#FBFBF8] tabular-nums"
                />
              </div>

              <div>
                <label htmlFor="sell-wear" className="block text-xs font-medium text-[#5C635A] mb-1">
                  Intensitas Pemakaian
                </label>
                <select
                  id="sell-wear"
                  value={wearLevel}
                  onChange={(e) => setWearLevel(e.target.value as 'jarang' | 'normal' | 'sering')}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6E4DC] bg-white"
                >
                  <option value="jarang">Jarang dipakai (1–5 kali)</option>
                  <option value="normal">Pemakaian normal</option>
                  <option value="sering">Pemakaian rutin</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-[#1C201B] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hasMinorFlaw}
                    onChange={(e) => setHasMinorFlaw(e.target.checked)}
                    className="rounded border-[#D8D5CB] accent-[#415A3E]"
                  />
                  <span>Ada tanda pemakaian minor (misalnya lipatan, pudar halus, atau goresan kecil)</span>
                </label>
                {hasMinorFlaw && (
                  <input
                    type="text"
                    placeholder="Jelaskan bagian minor agar calon pembeli mendapat info jujur..."
                    value={flawNote}
                    onChange={(e) => setFlawNote(e.target.value)}
                    className="mt-2 w-full px-3.5 py-2 rounded-xl border border-[#E6E4DC] bg-[#FBFBF8] text-sm"
                  />
                )}
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="sell-desc" className="block text-xs font-medium text-[#5C635A] mb-1">
                  Deskripsi Tambahan
                </label>
                <textarea
                  id="sell-desc"
                  rows={3}
                  placeholder="Ceritakan keunggulan, kecocokan gaya, atau kelengkapan barang..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6E4DC] bg-[#FBFBF8]"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="sell-video" className="block text-xs font-medium text-[#5C635A] mb-1">
                  Tautan Video Singkat (Opsional)
                </label>
                <input
                  id="sell-video"
                  type="url"
                  placeholder="https://..."
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6E4DC] bg-[#FBFBF8]"
                />
              </div>
            </div>

            {errorMsg && <p className="text-xs text-red-700 font-medium">{errorMsg}</p>}

            <div className="flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#415A3E] text-white text-sm font-medium hover:bg-[#344A31] transition-colors"
              >
                <span>Analisis Kondisi &amp; Hitung Harga</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </section>
        </form>
      )}

      {step === 2 && analysis && (
        <section className="bg-white border border-[#E6E4DC] rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#F0EEE7]">
            <div>
              <p className="text-xs text-[#5C635A]">Hasil Evaluasi Kategori {category}</p>
              <h2 className="text-2xl font-bold text-[#1C201B] mt-0.5">
                Skor Kondisi: {analysis.conditionScore}/100 ({analysis.conditionGrade})
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setStep(1)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5C635A] hover:text-[#1C201B]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Ubah Info Produk</span>
            </button>
          </div>

          <p className="text-sm text-[#3B403A] leading-relaxed">{analysis.conditionNotes}</p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {analysis.conditionDetails.map((d) => (
              <div
                key={d.aspect}
                className="p-4 rounded-xl bg-[#FBFBF8] border border-[#ECEAE2] space-y-1"
              >
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-[#1C201B]">{d.aspect}</span>
                  <span className="font-mono text-[#415A3E] tabular-nums">{d.score}/100</span>
                </div>
                <p className="text-xs text-[#415A3E]">{d.severity}</p>
                <p className="text-xs text-[#5C635A]">{d.note}</p>
              </div>
            ))}
          </div>

          <div className="flex justify-between items-center pt-4">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="px-5 py-2.5 rounded-full border border-[#D8D5CB] text-sm font-medium text-[#1C201B]"
            >
              Kembali
            </button>
            <button
              type="button"
              onClick={() => setStep(3)}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#415A3E] text-white text-sm font-medium hover:bg-[#344A31]"
            >
              <span>Lanjut ke Rekomendasi Harga</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      )}

      {step === 3 && analysis && pricing && (
        <section className="bg-white border border-[#E6E4DC] rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="space-y-1">
            <h2 className="text-2xl font-bold text-[#1C201B]">
              Rekomendasi Harga &amp; Publikasi Produk
            </h2>
            <p className="text-sm text-[#5C635A]">{pricing.priceExplanation}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-[#F4F6F1] border border-[#DCE2D6] rounded-2xl p-5">
            <div>
              <p className="text-xs text-[#5C635A]">Batas Bawah Wajar</p>
              <p className="text-lg font-bold text-[#1C201B] tabular-nums mt-0.5">
                {formatRupiah(pricing.priceMin)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#5C635A]">Saran Optimal Sistem</p>
              <p className="text-lg font-bold text-[#415A3E] tabular-nums mt-0.5">
                {formatRupiah(pricing.priceSuggested)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#5C635A]">Batas Atas Wajar</p>
              <p className="text-lg font-bold text-[#1C201B] tabular-nums mt-0.5">
                {formatRupiah(pricing.priceMax)}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="final-selling-price" className="block text-sm font-semibold text-[#1C201B]">
              Tentukan Harga Jual Akhir Anda (Rp)
            </label>
            <input
              id="final-selling-price"
              type="number"
              min={5000}
              step={1000}
              value={sellingPrice}
              onChange={(e) => setSellingPrice(Number(e.target.value))}
              className="w-full sm:w-72 px-4 py-3 rounded-xl border border-[#D8D5CB] bg-[#FBFBF8] text-lg font-bold text-[#1C201B] tabular-nums"
            />
          </div>

          {errorMsg && <p className="text-xs text-red-700 font-medium">{errorMsg}</p>}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#F0EEE7]">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="px-5 py-2.5 rounded-full border border-[#D8D5CB] text-sm font-medium text-[#1C201B]"
            >
              Kembali ke Analisis
            </button>

            {!user ? (
              <button
                type="button"
                onClick={onRequireAuth}
                className="px-6 py-3 rounded-full bg-[#415A3E] text-white text-sm font-medium hover:bg-[#344A31]"
              >
                Masuk dengan Google untuk Publikasi
              </button>
            ) : (
              <button
                type="button"
                disabled={publishing}
                onClick={handlePublish}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#415A3E] text-white text-sm font-medium hover:bg-[#344A31] disabled:opacity-50"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{publishing ? 'Mempublikasikan...' : 'Publikasikan ke Katalog'}</span>
              </button>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
