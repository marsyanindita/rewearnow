import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { SEED_PRODUCTS, SEED_REVIEWS } from '../data/catalogMeta';
import { db, handleFirestoreError, OperationType } from '../firebase/config';
import type {
  CartItem,
  Order,
  OrderStatus,
  PaymentMethod,
  Product,
  ProductMessage,
  ProductReview,
  ShippingAddress,
  UserPrivateInfo,
} from '../types/rewear';
import { computeShippingCost } from '../utils/pricingEngine';

function tsToIso(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now()}-${rand}`;
}

function mapDocToProduct(docId: string, raw: Record<string, unknown>): Product {
  return {
    id: String(raw.id ?? docId),
    sellerUid: String(raw.sellerUid ?? ''),
    sellerName: String(raw.sellerName ?? 'Penjual ReWear'),
    name: String(raw.name ?? ''),
    category: (raw.category as Product['category']) ?? 'Pakaian',
    subCategory: String(raw.subCategory ?? ''),
    brand: String(raw.brand ?? 'Tanpa Merek'),
    photos: Array.isArray(raw.photos) ? raw.photos.map(String) : [],
    videoUrl: String(raw.videoUrl ?? ''),
    illustrationPreset: String(raw.illustrationPreset ?? 'kemeja'),
    initialPrice: Number(raw.initialPrice ?? 100000),
    usageMonths: Number(raw.usageMonths ?? 0),
    usageLabel: String(raw.usageLabel ?? `${raw.usageMonths ?? 0} bulan`),
    description: String(raw.description ?? ''),
    attributes: (raw.attributes as Product['attributes']) ?? {
      size: 'M',
      color: '-',
      material: '-',
    },
    conditionScore: Number(raw.conditionScore ?? 85),
    conditionGrade: (raw.conditionGrade as Product['conditionGrade']) ?? 'Sangat Baik',
    conditionDetails: Array.isArray(raw.conditionDetails)
      ? (raw.conditionDetails as Product['conditionDetails'])
      : [],
    conditionNotes: String(raw.conditionNotes ?? ''),
    analysisMode: (raw.analysisMode as Product['analysisMode']) ?? 'rule_simulation',
    priceMin: Number(raw.priceMin ?? 50000),
    priceMax: Number(raw.priceMax ?? 100000),
    priceSuggested: Number(raw.priceSuggested ?? 75000),
    sellingPrice: Number(raw.sellingPrice ?? 75000),
    priceExplanation: String(raw.priceExplanation ?? ''),
    status: (raw.status as Product['status']) ?? 'published',
    stock: Number(raw.stock ?? 1),
    isDemo: Boolean(raw.isDemo),
    createdAt: tsToIso(raw.createdAt),
    updatedAt: tsToIso(raw.updatedAt),
  };
}

export async function syncUserProfile(user: User): Promise<void> {
  const path = `users/${user.uid}`;
  try {
    const userRef = doc(db, 'users', user.uid);
    const snap = await getDoc(userRef);
    const displayName = (user.displayName || user.email?.split('@')[0] || 'Pengguna ReWear').slice(0, 100);
    if (!snap.exists()) {
      await setDoc(userRef, {
        uid: user.uid,
        displayName,
        photoURL: (user.photoURL || '').slice(0, 500),
        city: 'Jakarta',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(userRef, {
        displayName,
        photoURL: (user.photoURL || '').slice(0, 500),
        updatedAt: serverTimestamp(),
      });
    }

    const privRef = doc(db, 'users', user.uid, 'private', 'info');
    const privSnap = await getDoc(privRef);
    if (!privSnap.exists()) {
      await setDoc(privRef, {
        uid: user.uid,
        email: (user.email || '').slice(0, 160),
        phone: '',
        address: '',
        city: 'Jakarta',
        postalCode: '',
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function getUserPrivateInfo(uid: string): Promise<UserPrivateInfo | null> {
  const path = `users/${uid}/private/info`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'private', 'info'));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      uid: String(d.uid ?? uid),
      email: String(d.email ?? ''),
      phone: String(d.phone ?? ''),
      address: String(d.address ?? ''),
      city: String(d.city ?? ''),
      postalCode: String(d.postalCode ?? ''),
      updatedAt: tsToIso(d.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserPrivateInfo(
  uid: string,
  info: Omit<UserPrivateInfo, 'uid' | 'updatedAt'>
): Promise<void> {
  const path = `users/${uid}/private/info`;
  try {
    await setDoc(doc(db, 'users', uid, 'private', 'info'), {
      uid,
      email: info.email.trim().slice(0, 160),
      phone: info.phone.trim().slice(0, 30),
      address: info.address.trim().slice(0, 400),
      city: info.city.trim().slice(0, 80),
      postalCode: info.postalCode.trim().slice(0, 12),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchPublishedProducts(): Promise<Product[]> {
  const path = 'products';
  try {
    const q = query(collection(db, path), where('status', '==', 'published'), limit(100));
    const snap = await getDocs(q);
    const liveProducts = snap.docs.map((d) => mapDocToProduct(d.id, d.data()));
    const liveIds = new Set(liveProducts.map((p) => p.id));
    const demoFallback = SEED_PRODUCTS.filter((p) => !liveIds.has(p.id));
    return [...liveProducts, ...demoFallback].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchSellerProducts(sellerUid: string): Promise<Product[]> {
  const path = 'products';
  try {
    const q = query(collection(db, path), where('sellerUid', '==', sellerUid), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapDocToProduct(d.id, d.data()))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createSellerProduct(
  input: Omit<Product, 'id' | 'sellerUid' | 'sellerName' | 'status' | 'stock' | 'isDemo' | 'createdAt' | 'updatedAt'>,
  user: User
): Promise<Product> {
  const id = makeId('rw');
  const path = `products/${id}`;
  const sellerName = (user.displayName || user.email?.split('@')[0] || 'Penjual ReWear').slice(0, 100);
  const sanitizedPhotos = input.photos.slice(0, 5);
  const priceMin = Math.max(1000, Math.round(input.priceMin));
  const priceMax = Math.max(priceMin, Math.round(input.priceMax));

  const payload = {
    id,
    sellerUid: user.uid,
    sellerName,
    name: input.name.trim().slice(0, 140),
    category: input.category,
    subCategory: input.subCategory.trim().slice(0, 60),
    brand: input.brand.trim().slice(0, 80),
    photos: sanitizedPhotos,
    videoUrl: (input.videoUrl || '').trim().slice(0, 500),
    illustrationPreset: (input.illustrationPreset || 'kemeja').slice(0, 40),
    initialPrice: Math.max(1000, Math.round(input.initialPrice)),
    usageMonths: Math.max(0, Math.min(240, Math.round(input.usageMonths))),
    usageLabel: (input.usageLabel || `${input.usageMonths} bulan`).slice(0, 80),
    description: (input.description || '').trim().slice(0, 1500),
    attributes: {
      size: String(input.attributes?.size || 'All Size').slice(0, 40),
      color: String(input.attributes?.color || '-').slice(0, 40),
      material: String(input.attributes?.material || '-').slice(0, 60),
    },
    conditionScore: Math.max(0, Math.min(100, Math.round(input.conditionScore))),
    conditionGrade: input.conditionGrade,
    conditionDetails: input.conditionDetails.slice(0, 8),
    conditionNotes: (input.conditionNotes || '').slice(0, 600),
    analysisMode: input.analysisMode,
    priceMin,
    priceMax,
    priceSuggested: Math.max(1000, Math.round(input.priceSuggested)),
    sellingPrice: Math.max(1000, Math.round(input.sellingPrice)),
    priceExplanation: (input.priceExplanation || '').slice(0, 500),
    status: 'published' as const,
    stock: 1,
    isDemo: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'products', id), payload);
    const now = new Date().toISOString();
    return {
      ...payload,
      createdAt: now,
      updatedAt: now,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateSellerProduct(
  productId: string,
  updates: {
    name?: string;
    description?: string;
    sellingPrice?: number;
    status?: Product['status'];
    stock?: number;
  }
): Promise<void> {
  const path = `products/${productId}`;
  try {
    const clean: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (updates.name !== undefined) clean.name = updates.name.trim().slice(0, 140);
    if (updates.description !== undefined) clean.description = updates.description.trim().slice(0, 1500);
    if (updates.sellingPrice !== undefined) clean.sellingPrice = Math.max(1000, Math.round(updates.sellingPrice));
    if (updates.status !== undefined) clean.status = updates.status;
    if (updates.stock !== undefined) clean.stock = updates.stock;
    await updateDoc(doc(db, 'products', productId), clean);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteSellerProduct(productId: string): Promise<void> {
  const path = `products/${productId}`;
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchCart(uid: string): Promise<CartItem[]> {
  const path = `users/${uid}/cart`;
  try {
    const q = query(collection(db, 'users', uid, 'cart'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        userId: String(data.userId ?? uid),
        productId: String(data.productId ?? d.id),
        productName: String(data.productName ?? ''),
        brand: String(data.brand ?? ''),
        category: (data.category as CartItem['category']) ?? 'Pakaian',
        price: Number(data.price ?? 0),
        photo: String(data.photo ?? ''),
        size: String(data.size ?? ''),
        conditionGrade: String(data.conditionGrade ?? ''),
        sellerUid: String(data.sellerUid ?? ''),
        sellerName: String(data.sellerName ?? ''),
        addedAt: tsToIso(data.addedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addToCartFirestore(uid: string, product: Product): Promise<void> {
  const path = `users/${uid}/cart/${product.id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'cart', product.id), {
      userId: uid,
      productId: product.id,
      productName: product.name.slice(0, 140),
      brand: product.brand.slice(0, 80),
      category: product.category,
      price: Math.max(1000, Math.round(product.sellingPrice)),
      photo: (product.photos[0] || '').slice(0, 450000),
      size: (product.attributes?.size || 'All Size').slice(0, 40),
      conditionGrade: product.conditionGrade.slice(0, 40),
      sellerUid: product.sellerUid,
      sellerName: product.sellerName.slice(0, 100),
      addedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removeFromCartFirestore(uid: string, productId: string): Promise<void> {
  const path = `users/${uid}/cart/${productId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'cart', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchFavorites(uid: string): Promise<string[]> {
  const path = `users/${uid}/favorites`;
  try {
    const q = query(collection(db, 'users', uid, 'favorites'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => String(d.data().productId ?? d.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function toggleFavoriteFirestore(
  uid: string,
  productId: string,
  shouldFavorite: boolean
): Promise<void> {
  const path = `users/${uid}/favorites/${productId}`;
  try {
    const ref = doc(db, 'users', uid, 'favorites', productId);
    if (shouldFavorite) {
      await setDoc(ref, {
        userId: uid,
        productId,
        addedAt: serverTimestamp(),
      });
    } else {
      await deleteDoc(ref);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function placeOrdersFirestore(
  user: User,
  items: CartItem[],
  shippingAddress: ShippingAddress,
  paymentMethod: PaymentMethod,
  courier: string,
  allProducts: Product[]
): Promise<Order[]> {
  const grouped = new Map<string, CartItem[]>();
  for (const item of items) {
    const list = grouped.get(item.sellerUid) ?? [];
    list.push(item);
    grouped.set(item.sellerUid, list);
  }

  const createdOrders: Order[] = [];
  const productMap = new Map(allProducts.map((p) => [p.id, p]));
  const buyerName = (user.displayName || shippingAddress.recipientName || 'Pembeli ReWear').slice(0, 100);

  const batch = writeBatch(db);
  const shippingPerOrder = computeShippingCost(shippingAddress.city, courier);

  for (const [sellerUid, groupItems] of grouped.entries()) {
    const orderId = makeId('ord');
    const orderNumber = `RW-${new Date().toISOString().slice(2, 10).replace(/-/g, '')}-${Math.floor(1000 + Math.random() * 9000)}`;
    const subtotal = groupItems.reduce((sum, i) => sum + i.price, 0);
    const totalAmount = subtotal + shippingPerOrder;
    const sellerName = (groupItems[0]?.sellerName || 'Penjual ReWear').slice(0, 100);
    const paymentStatus: Order['paymentStatus'] =
      paymentMethod === 'QRIS' ? 'paid_simulated' : 'cod_pending';

    const orderDoc = {
      orderNumber,
      buyerUid: user.uid,
      buyerName,
      sellerUid,
      sellerName,
      items: groupItems.map((i) => ({
        productId: i.productId,
        name: i.productName.slice(0, 140),
        brand: i.brand.slice(0, 80),
        price: i.price,
        photo: i.photo.slice(0, 450000),
        size: i.size.slice(0, 40),
        sellerUid: i.sellerUid,
      })),
      subtotal,
      shippingCost: shippingPerOrder,
      totalAmount,
      paymentMethod,
      paymentStatus,
      shippingAddress: {
        recipientName: shippingAddress.recipientName.trim().slice(0, 100),
        phone: shippingAddress.phone.trim().slice(0, 30),
        address: shippingAddress.address.trim().slice(0, 400),
        city: shippingAddress.city.trim().slice(0, 80),
        postalCode: shippingAddress.postalCode.trim().slice(0, 12),
      },
      courier,
      trackingNumber: '',
      status: 'menunggu_konfirmasi' as const,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    batch.set(doc(db, 'orders', orderId), orderDoc);

    for (const item of groupItems) {
      batch.delete(doc(db, 'users', user.uid, 'cart', item.productId));
      const matched = productMap.get(item.productId);
      if (matched && !matched.isDemo && matched.stock === 1 && matched.status === 'published') {
        batch.update(doc(db, 'products', item.productId), {
          status: 'sold',
          stock: 0,
          updatedAt: serverTimestamp(),
        });
      }
    }

    const now = new Date().toISOString();
    createdOrders.push({
      id: orderId,
      ...orderDoc,
      createdAt: now,
      updatedAt: now,
    });
  }

  try {
    await batch.commit();
    return createdOrders;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'orders');
  }
}

function mapDocToOrder(docId: string, d: Record<string, unknown>): Order {
  return {
    id: docId,
    orderNumber: String(d.orderNumber ?? docId),
    buyerUid: String(d.buyerUid ?? ''),
    buyerName: String(d.buyerName ?? ''),
    sellerUid: String(d.sellerUid ?? ''),
    sellerName: String(d.sellerName ?? ''),
    items: Array.isArray(d.items) ? (d.items as Order['items']) : [],
    subtotal: Number(d.subtotal ?? 0),
    shippingCost: Number(d.shippingCost ?? 0),
    totalAmount: Number(d.totalAmount ?? 0),
    paymentMethod: (d.paymentMethod as PaymentMethod) ?? 'QRIS',
    paymentStatus: (d.paymentStatus as Order['paymentStatus']) ?? 'paid_simulated',
    shippingAddress: (d.shippingAddress as ShippingAddress) ?? {
      recipientName: '',
      phone: '',
      address: '',
      city: '',
      postalCode: '',
    },
    courier: String(d.courier ?? 'JNE Reguler'),
    trackingNumber: String(d.trackingNumber ?? ''),
    status: (d.status as OrderStatus) ?? 'menunggu_konfirmasi',
    createdAt: tsToIso(d.createdAt),
    updatedAt: tsToIso(d.updatedAt),
  };
}

export async function fetchBuyerOrders(uid: string): Promise<Order[]> {
  const path = 'orders';
  try {
    const q = query(collection(db, path), where('buyerUid', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapDocToOrder(d.id, d.data()))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchSellerOrders(uid: string): Promise<Order[]> {
  const path = 'orders';
  try {
    const q = query(collection(db, path), where('sellerUid', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapDocToOrder(d.id, d.data()))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateOrderStatusSeller(
  orderId: string,
  status: 'dikemas' | 'dikirim',
  courier: string,
  trackingNumber: string
): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status,
      courier: courier.trim().slice(0, 50),
      trackingNumber: trackingNumber.trim().slice(0, 60),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function confirmOrderReceivedBuyer(orderId: string): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status: 'selesai',
      paymentStatus: 'completed',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cancelOrderBuyer(orderId: string): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status: 'dibatalkan',
      paymentStatus: 'completed',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchProductReviews(productId: string): Promise<ProductReview[]> {
  const path = 'productReviews';
  try {
    const q = query(collection(db, path), where('productId', '==', productId), limit(50));
    const snap = await getDocs(q);
    const liveReviews = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        productId: String(data.productId ?? productId),
        authorUid: String(data.authorUid ?? ''),
        authorName: String(data.authorName ?? 'Pembeli'),
        rating: Number(data.rating ?? 5),
        comment: String(data.comment ?? ''),
        verifiedPurchase: Boolean(data.verifiedPurchase),
        createdAt: tsToIso(data.createdAt),
      };
    });
    const seed = SEED_REVIEWS[productId] ?? [];
    return [...liveReviews, ...seed].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function submitProductReview(
  productId: string,
  user: User,
  rating: number,
  comment: string,
  verifiedPurchase: boolean
): Promise<ProductReview> {
  const id = makeId('rev');
  const path = `productReviews/${id}`;
  const authorName = (user.displayName || user.email?.split('@')[0] || 'Pembeli ReWear').slice(0, 100);
  const clampedRating = Math.max(1, Math.min(5, Math.round(rating)));
  const cleanComment = comment.trim().slice(0, 800);

  try {
    await setDoc(doc(db, 'productReviews', id), {
      productId,
      authorUid: user.uid,
      authorName,
      rating: clampedRating,
      comment: cleanComment,
      verifiedPurchase,
      createdAt: serverTimestamp(),
    });
    return {
      id,
      productId,
      authorUid: user.uid,
      authorName,
      rating: clampedRating,
      comment: cleanComment,
      verifiedPurchase,
      createdAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

function mapDocToMessage(docId: string, d: Record<string, unknown>): ProductMessage {
  return {
    id: docId,
    productId: String(d.productId ?? ''),
    productName: String(d.productName ?? ''),
    buyerUid: String(d.buyerUid ?? ''),
    buyerName: String(d.buyerName ?? ''),
    sellerUid: String(d.sellerUid ?? ''),
    sellerName: String(d.sellerName ?? ''),
    question: String(d.question ?? ''),
    reply: d.reply ? String(d.reply) : undefined,
    status: (d.status as ProductMessage['status']) ?? 'open',
    createdAt: tsToIso(d.createdAt),
    updatedAt: tsToIso(d.updatedAt),
  };
}

export async function fetchBuyerProductMessages(
  productId: string,
  buyerUid: string
): Promise<ProductMessage[]> {
  const path = 'productMessages';
  try {
    const q = query(collection(db, path), where('buyerUid', '==', buyerUid), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapDocToMessage(d.id, d.data()))
      .filter((m) => m.productId === productId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchSellerMessages(sellerUid: string): Promise<ProductMessage[]> {
  const path = 'productMessages';
  try {
    const q = query(collection(db, path), where('sellerUid', '==', sellerUid), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapDocToMessage(d.id, d.data()))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function sendProductMessage(
  product: Product,
  user: User,
  question: string
): Promise<ProductMessage> {
  const id = makeId('msg');
  const path = `productMessages/${id}`;
  const buyerName = (user.displayName || user.email?.split('@')[0] || 'Pembeli ReWear').slice(0, 100);
  const cleanQuestion = question.trim().slice(0, 800);

  try {
    await setDoc(doc(db, 'productMessages', id), {
      productId: product.id,
      productName: product.name.slice(0, 140),
      buyerUid: user.uid,
      buyerName,
      sellerUid: product.sellerUid,
      sellerName: product.sellerName.slice(0, 100),
      question: cleanQuestion,
      status: 'open',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const now = new Date().toISOString();
    return {
      id,
      productId: product.id,
      productName: product.name,
      buyerUid: user.uid,
      buyerName,
      sellerUid: product.sellerUid,
      sellerName: product.sellerName,
      question: cleanQuestion,
      status: 'open',
      createdAt: now,
      updatedAt: now,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function replyProductMessage(messageId: string, replyText: string): Promise<void> {
  const path = `productMessages/${messageId}`;
  try {
    await updateDoc(doc(db, 'productMessages', messageId), {
      reply: replyText.trim().slice(0, 800),
      status: 'replied',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
