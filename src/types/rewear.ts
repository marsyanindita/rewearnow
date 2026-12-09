export type CategoryName = 'Pakaian' | 'Sepatu' | 'Tas' | 'Hijab' | 'Lainnya';

export type ConditionGrade =
  | 'Sangat Istimewa'
  | 'Sangat Baik'
  | 'Baik'
  | 'Cukup'
  | 'Kurang Baik';

export type ProductStatus = 'published' | 'sold' | 'archived';

export type OrderStatus =
  | 'menunggu_konfirmasi'
  | 'dikemas'
  | 'dikirim'
  | 'selesai'
  | 'dibatalkan';

export type PaymentMethod = 'QRIS' | 'COD';
export type PaymentStatus = 'paid_simulated' | 'cod_pending' | 'completed';

export interface ConditionDetail {
  aspect: string;
  severity: string;
  score: number;
  note: string;
}

export interface ProductAttributes {
  size: string;
  color: string;
  material: string;
  finishing?: string;
  capacity?: string;
}

export interface Product {
  id: string;
  sellerUid: string;
  sellerName: string;
  name: string;
  category: CategoryName;
  subCategory: string;
  brand: string;
  photos: string[];
  videoUrl: string;
  illustrationPreset: string;
  initialPrice: number;
  usageMonths: number;
  usageLabel: string;
  description: string;
  attributes: ProductAttributes;
  conditionScore: number;
  conditionGrade: ConditionGrade;
  conditionDetails: ConditionDetail[];
  conditionNotes: string;
  analysisMode: 'rule_simulation' | 'ai_vision';
  priceMin: number;
  priceMax: number;
  priceSuggested: number;
  sellingPrice: number;
  priceExplanation: string;
  status: ProductStatus;
  stock: number;
  isDemo: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CartItem {
  userId: string;
  productId: string;
  productName: string;
  brand: string;
  category: CategoryName;
  price: number;
  photo: string;
  size: string;
  conditionGrade: string;
  sellerUid: string;
  sellerName: string;
  addedAt: string;
}

export interface ShippingAddress {
  recipientName: string;
  phone: string;
  address: string;
  city: string;
  postalCode: string;
}

export interface OrderItem {
  productId: string;
  name: string;
  brand: string;
  price: number;
  photo: string;
  size: string;
  sellerUid: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  buyerUid: string;
  buyerName: string;
  sellerUid: string;
  sellerName: string;
  items: OrderItem[];
  subtotal: number;
  shippingCost: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  shippingAddress: ShippingAddress;
  courier: string;
  trackingNumber: string;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ProductReview {
  id: string;
  productId: string;
  authorUid: string;
  authorName: string;
  rating: number;
  comment: string;
  verifiedPurchase: boolean;
  createdAt: string;
}

export interface ProductMessage {
  id: string;
  productId: string;
  productName: string;
  buyerUid: string;
  buyerName: string;
  sellerUid: string;
  sellerName: string;
  question: string;
  reply?: string;
  status: 'open' | 'replied';
  createdAt: string;
  updatedAt: string;
}

export interface UserPrivateInfo {
  uid: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  postalCode: string;
  updatedAt: string;
}

export type AppRoute =
  | 'home'
  | 'catalog'
  | 'sell'
  | 'about'
  | 'cart'
  | 'product'
  | 'buyer-dashboard'
  | 'seller-dashboard'
  | 'auth';
