import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzePrelovedCondition,
  computeShippingCost,
  filterAndSortProducts,
  formatRupiah,
  getConditionGrade,
  recommendPrelovedPrice,
} from './pricingEngine';
import { SEED_PRODUCTS } from '../data/catalogMeta';

test('formatRupiah formats Indonesian currency cleanly', () => {
  assert.equal(formatRupiah(175000), 'Rp175.000');
  assert.equal(formatRupiah(0), 'Rp0');
});

test('getConditionGrade maps score thresholds accurately', () => {
  assert.equal(getConditionGrade(94), 'Sangat Istimewa');
  assert.equal(getConditionGrade(85), 'Sangat Baik');
  assert.equal(getConditionGrade(70), 'Baik');
  assert.equal(getConditionGrade(55), 'Cukup');
  assert.equal(getConditionGrade(40), 'Kurang Baik');
});

test('analyzePrelovedCondition evaluates category-specific aspects', () => {
  const res = analyzePrelovedCondition({
    name: 'Sneakers Kanvas',
    category: 'Sepatu',
    usageMonths: 4,
    wearLevel: 'jarang',
    hasMinorFlaw: false,
  });
  assert.ok(res.conditionScore >= 85 && res.conditionScore <= 98);
  assert.equal(res.conditionDetails.length, 6);
  assert.equal(res.conditionDetails[0].aspect, 'Kondisi Sol');
});

test('recommendPrelovedPrice calculates bounded range below initial price', () => {
  const res = recommendPrelovedPrice({
    initialPrice: 500000,
    conditionScore: 88,
    usageMonths: 6,
    category: 'Pakaian',
    brand: 'Uniqlo',
  });
  assert.ok(res.priceMin < res.priceSuggested);
  assert.ok(res.priceSuggested < res.priceMax);
  assert.ok(res.priceMax <= 500000);
});

test('filterAndSortProducts filters by category and search query', () => {
  const hijab = filterAndSortProducts(SEED_PRODUCTS, {
    search: '',
    category: 'Hijab',
    brand: 'Semua',
    size: 'Semua',
    conditionGrade: 'Semua',
    maxPrice: null,
    source: 'all',
    sort: 'newest',
  });
  assert.equal(hijab.length, 1);
  assert.equal(hijab[0].id, 'demo-hijab-pashmina');

  const sortedAsc = filterAndSortProducts(SEED_PRODUCTS, {
    search: '',
    category: 'Semua',
    brand: 'Semua',
    size: 'Semua',
    conditionGrade: 'Semua',
    maxPrice: null,
    source: 'all',
    sort: 'price_asc',
  });
  assert.ok(sortedAsc[0].sellingPrice <= sortedAsc[1].sellingPrice);
});

test('computeShippingCost adjusts rate based on destination city', () => {
  const jkt = computeShippingCost('Jakarta Selatan', 'JNE Reguler');
  const sby = computeShippingCost('Surabaya', 'JNE Reguler');
  assert.equal(jkt, 14000);
  assert.equal(sby, 23000);
});
