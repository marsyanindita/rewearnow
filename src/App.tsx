import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AboutView } from './components/AboutView';
import { AuthView } from './components/AuthView';
import { BuyerDashboardView } from './components/BuyerDashboardView';
import { CartCheckoutView } from './components/CartCheckoutView';
import { CatalogView } from './components/CatalogView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { HomeView } from './components/HomeView';
import { ProductDetailView } from './components/ProductDetailView';
import { SellerDashboardView } from './components/SellerDashboardView';
import { SellView } from './components/SellView';
import { SEED_PRODUCTS } from './data/catalogMeta';
import { auth, googleProvider } from './firebase/config';
import {
  addToCartFirestore,
  fetchCart,
  fetchFavorites,
  fetchPublishedProducts,
  removeFromCartFirestore,
  syncUserProfile,
  toggleFavoriteFirestore,
} from './services/firestoreService';
import type { AppRoute, CartItem, CategoryName, Product } from './types/rewear';
import type { CatalogFilterState } from './utils/pricingEngine';

const GUEST_CART_KEY = 'rewear_guest_cart_v1';
const GUEST_FAV_KEY = 'rewear_guest_fav_v1';

function readGuestCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(GUEST_CART_KEY);
    return raw ? (JSON.parse(raw) as CartItem[]) : [];
  } catch {
    return [];
  }
}

function readGuestFavs(): string[] {
  try {
    const raw = localStorage.getItem(GUEST_FAV_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>('home');
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  const [products, setProducts] = useState<Product[]>(SEED_PRODUCTS);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);

  const [cartItems, setCartItems] = useState<CartItem[]>(() => readGuestCart());
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => readGuestFavs());

  const [filters, setFilters] = useState<CatalogFilterState>({
    search: '',
    category: 'Semua',
    brand: 'Semua',
    size: 'Semua',
    conditionGrade: 'Semua',
    maxPrice: null,
    source: 'all',
    sort: 'newest',
  });

  const loadCatalog = useCallback(async () => {
    setLoadingProducts(true);
    try {
      const list = await fetchPublishedProducts();
      setProducts(list);
    } catch {
      setProducts(SEED_PRODUCTS);
    } finally {
      setLoadingProducts(false);
    }
  }, []);

  useEffect(() => {
    void loadCatalog();
  }, [loadCatalog]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);

      if (nextUser) {
        try {
          await syncUserProfile(nextUser);

          const guestCart = readGuestCart();
          const guestFavs = readGuestFavs();

          if (guestCart.length > 0) {
            for (const item of guestCart) {
              const matched = products.find((p) => p.id === item.productId);
              if (matched) await addToCartFirestore(nextUser.uid, matched);
            }
            localStorage.removeItem(GUEST_CART_KEY);
          }

          if (guestFavs.length > 0) {
            for (const pid of guestFavs) {
              await toggleFavoriteFirestore(nextUser.uid, pid, true);
            }
            localStorage.removeItem(GUEST_FAV_KEY);
          }

          const [remoteCart, remoteFavs] = await Promise.all([
            fetchCart(nextUser.uid),
            fetchFavorites(nextUser.uid),
          ]);
          setCartItems(remoteCart);
          setFavoriteIds(remoteFavs);
        } catch (err) {
          console.error('Gagal menyinkronkan sesi pengguna:', err);
        }
      } else {
        setCartItems(readGuestCart());
        setFavoriteIds(readGuestFavs());
      }
    });

    return unsub;
  }, []);

  const favoritesSet = useMemo(() => new Set(favoriteIds), [favoriteIds]);
  const selectedProduct = useMemo(
    () => products.find((p) => p.id === selectedProductId) ?? null,
    [products, selectedProductId]
  );

  const navigate = (nextRoute: AppRoute) => {
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleGoogleSignIn = async () => {
    setAuthLoading(true);
    setAuthError('');
    try {
      await signInWithPopup(auth, googleProvider);
      if (route === 'auth') {
        navigate('home');
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Gagal masuk dengan Google.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setCartItems([]);
    setFavoriteIds([]);
    navigate('home');
  };

  const handleToggleFavorite = async (productId: string) => {
    const nextState = !favoritesSet.has(productId);
    const updated = nextState
      ? [...favoriteIds, productId]
      : favoriteIds.filter((id) => id !== productId);
    setFavoriteIds(updated);

    if (user) {
      await toggleFavoriteFirestore(user.uid, productId, nextState);
    } else {
      localStorage.setItem(GUEST_FAV_KEY, JSON.stringify(updated));
    }
  };

  const handleAddToCart = async (product: Product) => {
    if (cartItems.some((c) => c.productId === product.id)) return;
    const newItem: CartItem = {
      userId: user?.uid ?? 'guest',
      productId: product.id,
      productName: product.name,
      brand: product.brand,
      category: product.category,
      price: product.sellingPrice,
      photo: product.photos[0] || '',
      size: product.attributes?.size || 'All Size',
      conditionGrade: product.conditionGrade,
      sellerUid: product.sellerUid,
      sellerName: product.sellerName,
      addedAt: new Date().toISOString(),
    };
    const nextCart = [...cartItems, newItem];
    setCartItems(nextCart);

    if (user) {
      await addToCartFirestore(user.uid, product);
    } else {
      localStorage.setItem(GUEST_CART_KEY, JSON.stringify(nextCart));
    }
  };

  const handleBuyNow = async (product: Product) => {
    await handleAddToCart(product);
    navigate('cart');
  };

  const handleRemoveFromCart = async (productId: string) => {
    const nextCart = cartItems.filter((c) => c.productId !== productId);
    setCartItems(nextCart);
    if (user) {
      await removeFromCartFirestore(user.uid, productId);
    } else {
      localStorage.setItem(GUEST_CART_KEY, JSON.stringify(nextCart));
    }
  };

  const handleSelectProduct = (product: Product) => {
    setSelectedProductId(product.id);
    navigate('product');
  };

  const handleSelectCategory = (category: CategoryName) => {
    setFilters((prev) => ({ ...prev, category }));
    navigate('catalog');
  };

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col bg-[#FBFBF8] text-[#1C201B]">
        <Header
          currentRoute={route}
          cartCount={cartItems.length}
          user={authReady ? user : null}
          onNavigate={navigate}
        />

        <main className="flex-1">
          {route === 'home' && (
            <HomeView
              products={products}
              favorites={favoritesSet}
              onToggleFavorite={handleToggleFavorite}
              onSelectProduct={handleSelectProduct}
              onSelectCategory={handleSelectCategory}
              onNavigate={navigate}
            />
          )}

          {route === 'catalog' && (
            <CatalogView
              products={products}
              loading={loadingProducts}
              filters={filters}
              favorites={favoritesSet}
              onChangeFilters={setFilters}
              onReload={loadCatalog}
              onToggleFavorite={handleToggleFavorite}
              onSelectProduct={handleSelectProduct}
            />
          )}

          {route === 'product' && selectedProduct && (
            <ProductDetailView
              product={selectedProduct}
              user={user}
              isFavorite={favoritesSet.has(selectedProduct.id)}
              inCart={cartItems.some((c) => c.productId === selectedProduct.id)}
              onBack={() => navigate('catalog')}
              onAddToCart={handleAddToCart}
              onBuyNow={handleBuyNow}
              onToggleFavorite={handleToggleFavorite}
              onRequireAuth={handleGoogleSignIn}
            />
          )}

          {route === 'sell' && (
            <SellView
              user={user}
              onPublished={(created) => {
                setProducts((prev) => [created, ...prev]);
                setSelectedProductId(created.id);
                navigate('product');
              }}
              onRequireAuth={handleGoogleSignIn}
            />
          )}

          {route === 'cart' && (
            <CartCheckoutView
              user={user}
              cartItems={cartItems}
              allProducts={products}
              onRemoveItem={handleRemoveFromCart}
              onOrderSuccess={() => {
                setCartItems([]);
                void loadCatalog();
              }}
              onNavigate={navigate}
              onRequireAuth={handleGoogleSignIn}
            />
          )}

          {route === 'buyer-dashboard' && (
            <BuyerDashboardView
              user={user}
              products={products}
              favorites={favoritesSet}
              onToggleFavorite={handleToggleFavorite}
              onSelectProduct={handleSelectProduct}
              onNavigate={navigate}
              onSignIn={handleGoogleSignIn}
              onSignOut={handleSignOut}
            />
          )}

          {route === 'seller-dashboard' && (
            <SellerDashboardView
              user={user}
              onProductsChanged={loadCatalog}
              onNavigate={navigate}
              onSignIn={handleGoogleSignIn}
            />
          )}

          {route === 'about' && <AboutView onNavigate={navigate} />}

          {route === 'auth' && (
            <AuthView
              loading={authLoading}
              error={authError}
              onGoogleSignIn={handleGoogleSignIn}
            />
          )}
        </main>

        <Footer onNavigate={navigate} />
      </div>
    </ErrorBoundary>
  );
}
