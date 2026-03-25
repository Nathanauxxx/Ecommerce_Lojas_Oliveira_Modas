import React, { useEffect, useMemo, useState } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import AdminProductsPage from './admin/AdminProductsPage';
import { logError, logWarning } from './observability/clientLogger';
import { Hero as CatalogHero, ProductGrid as CatalogProductGrid } from './storefront/Catalog';
import {
  CartDrawer as StorefrontCartDrawer,
  Footer as StorefrontFooter,
  NavBar as StorefrontNavBar,
} from './storefront/StorefrontShell';
import {
  CheckoutPage as StorefrontCheckoutPage,
  PaymentReturnPage as StorefrontPaymentReturnPage,
} from './storefront/CheckoutFlow';
import {
  AccountPage as StorefrontAccountPage,
  MyOrdersPage as StorefrontMyOrdersPage,
  OrderDetailPage as StorefrontOrderDetailPage,
  ProductDetailPage as StorefrontProductDetailPage,
} from './storefront/CustomerPages';
import AuthModal from './storefront/AuthModal';
import {
  API_BASE,
  AUTH_STORAGE_KEY,
  CART_STORAGE_KEY,
  FILTERS_STORAGE_KEY,
  getCartItemKey,
  getInitialFilterState,
  readFiltersFromUrl,
  safeReadJson,
  safeWriteJson,
} from './storefront/shared';

function App() {
  const initialFilters = useMemo(() => getInitialFilterState(), []);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [cart, setCart] = useState(() => safeReadJson(CART_STORAGE_KEY, []));
  const [auth, setAuth] = useState(() => {
    const saved = safeReadJson(AUTH_STORAGE_KEY, null);
    if (!saved || typeof saved.access !== 'string' || !saved.access.trim()) {
      return null;
    }
    return {
      access: saved.access,
      username: saved.username || '',
      is_staff: Boolean(saved.is_staff),
      roles: Array.isArray(saved.roles) ? saved.roles : [],
    };
  });
  const [authOpen, setAuthOpen] = useState(false);
  const [sessionNotice, setSessionNotice] = useState('');
  const [cartOpen, setCartOpen] = useState(false);
  const [category, setCategory] = useState(initialFilters.category);
  const [sortBy, setSortBy] = useState(initialFilters.sortBy);
  const [priceLimit, setPriceLimit] = useState(initialFilters.price);

  const loadCatalogProducts = async (signal) => {
    try {
      setLoading(true);
      const res = await fetch(`${API_BASE}/products`, signal ? { signal } : undefined);
      if (!res.ok) throw new Error('failed');
      const data = await res.json();
      const fetched = data.items ?? [];
      setProducts(fetched);
      const highest = fetched.reduce((max, item) => Math.max(max, item.price ?? 0), 0);
      setPriceLimit((prev) => {
        if (prev === 0) return highest;
        return Math.min(prev, highest || prev);
      });
      setError(false);
    } catch (err) {
      if (err.name !== 'AbortError') {
        logError(
          'catalog.load_failed',
          {
            endpoint: `${API_BASE}/products`,
          },
          err
        );
        setError(true);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    loadCatalogProducts(controller.signal);
    return () => controller.abort();
  }, []);

  const handleAddToCart = (product, selectedVariant) => {
    if (!selectedVariant?.in_stock) {
      setSessionNotice('Selecione um tamanho com estoque disponivel para adicionar ao carrinho.');
      return;
    }
    const cartKey = getCartItemKey(product.id, selectedVariant.size);
    setCart((prev) => {
      const existing = prev.find((item) => item.cartKey === cartKey);
      if (existing) {
        if (existing.qty >= (existing.stock_quantity ?? existing.qty)) {
          setSessionNotice(
            `Voce ja atingiu o limite de estoque para ${product.name} no tamanho ${selectedVariant.size}.`
          );
          return prev;
        }
        return prev.map((item) =>
          item.cartKey === cartKey ? { ...item, qty: item.qty + 1 } : item
        );
      }
      return [
        ...prev,
        {
          ...product,
          cartKey,
          variant_id: selectedVariant.id,
          size: selectedVariant.size,
          stock_quantity: selectedVariant.stock_quantity,
          qty: 1,
        },
      ];
    });
    setSessionNotice('');
    setCartOpen(true);
  };

  const handleIncrement = (cartKey) => {
    setCart((prev) =>
      prev.map((item) => {
        if (item.cartKey !== cartKey) return item;
        if (item.qty >= (item.stock_quantity ?? item.qty)) return item;
        return { ...item, qty: item.qty + 1 };
      })
    );
  };

  const handleDecrement = (cartKey) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.cartKey === cartKey ? { ...item, qty: Math.max(1, item.qty - 1) } : item
        )
        .filter((item) => item.qty > 0)
    );
  };

  const handleRemove = (cartKey) =>
    setCart((prev) => prev.filter((item) => item.cartKey !== cartKey));

  const handleOrderPlaced = () => {
    setCart([]);
    setCartOpen(false);
  };

  const handleRepeatOrder = (orderItems) => {
    const catalogMap = new Map(products.map((p) => [p.id, p]));
    const rebuiltCart = orderItems
      .filter((item) => Number(item.qty) > 0)
      .map((item) => {
        const catalogProduct = catalogMap.get(item.id);
        const selectedVariant = catalogProduct?.variants?.find(
          (variant) => variant.size === item.size
        );
        return {
          id: item.id,
          cartKey: getCartItemKey(item.id, item.size),
          name: catalogProduct?.name || item.name,
          price: catalogProduct?.price ?? item.unit_price ?? 0,
          category: catalogProduct?.category || 'Produto',
          image:
            catalogProduct?.image ||
            'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=400&q=80',
          size: item.size || selectedVariant?.size || '',
          stock_quantity: selectedVariant?.stock_quantity ?? Number(item.qty),
          qty: Number(item.qty),
        };
      });
    setCart(rebuiltCart);
    setCartOpen(true);
  };

  const handleLoginSuccess = (payload) => {
    setAuth({
      access: payload.access,
      username: payload.username || payload.user?.username || '',
      is_staff: Boolean(payload.is_staff ?? payload.user?.is_staff),
      roles: Array.isArray(payload.roles)
        ? payload.roles
        : Array.isArray(payload.user?.roles)
          ? payload.user.roles
          : [],
    });
    setSessionNotice('');
  };

  const handleProfileUpdated = (profile) => {
    setAuth((current) =>
      current
        ? {
            ...current,
            username: profile.username || current.username,
            is_staff: Boolean(profile.is_staff ?? current.is_staff),
            roles: Array.isArray(profile.roles) ? profile.roles : current.roles || [],
          }
        : current
    );
  };

  const handleLogout = async () => {
    try {
      await fetch(`${API_BASE}/auth/logout/`, {
        method: 'POST',
        credentials: 'include',
        headers: auth?.access ? { Authorization: `Bearer ${auth.access}` } : {},
      });
    } catch (err) {
      logWarning('auth.logout_failed', {
        detail: err?.message || 'unexpected_error',
      });
    } finally {
      setAuth(null);
      setSessionNotice('');
    }
  };

  const handleAccountDeleted = () => {
    setAuth(null);
    setSessionNotice('Sua conta foi removida com sucesso.');
  };

  const refreshAccessToken = async ({ silent = false } = {}) => {
    try {
      const res = await fetch(`${API_BASE}/auth/token/refresh/`, {
        method: 'POST',
        credentials: 'include',
      });
      if (!res.ok) {
        logWarning('auth.refresh_rejected', { status_code: res.status });
        if (!silent) {
          setAuth(null);
          setSessionNotice('Sua sessao expirou. Faca login novamente para continuar.');
        }
        return null;
      }
      const data = await res.json();
      if (!data?.access) {
        return null;
      }
      setAuth((current) => {
        const currentState = current || {};
        return {
          ...currentState,
          access: data.access,
          username: currentState.username || '',
          is_staff: Boolean(currentState.is_staff),
          roles: Array.isArray(currentState.roles) ? currentState.roles : [],
        };
      });
      return data.access;
    } catch (err) {
      logError('auth.refresh_failed', {}, err);
      if (!silent) {
        setAuth(null);
        setSessionNotice('Sua sessao expirou. Faca login novamente para continuar.');
      }
      return null;
    }
  };

  const authFetch = async (url, init = {}) => {
    const makeRequest = (token) =>
      fetch(url, {
        ...init,
        credentials: init.credentials || 'include',
        headers: {
          ...(init.headers || {}),
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });

    const first = await makeRequest(auth?.access);
    if (first.status !== 401) return first;

    const newAccess = await refreshAccessToken();
    if (!newAccess) return first;

    return makeRequest(newAccess);
  };

  useEffect(() => {
    if (auth?.access) return undefined;

    let active = true;
    (async () => {
      const nextAccess = await refreshAccessToken({ silent: true });
      if (!active || !nextAccess) return;
      setSessionNotice('');
    })();

    return () => {
      active = false;
    };
  }, [auth?.access]);

  useEffect(() => {
    if (!auth?.access) return;
    if (typeof auth.is_staff === 'boolean' && Array.isArray(auth.roles) && auth.roles.length > 0) {
      return;
    }

    let active = true;
    (async () => {
      try {
        const res = await fetch(`${API_BASE}/auth/me/`, {
          credentials: 'include',
          headers: { Authorization: `Bearer ${auth.access}` },
        });
        if (!res.ok) return;
        const data = await res.json().catch(() => ({}));
        if (!active) return;
        setAuth((current) =>
          current
            ? {
                ...current,
                username: data.username || current.username || '',
                is_staff: Boolean(data.is_staff),
                roles: Array.isArray(data.roles) ? data.roles : current.roles || [],
              }
            : current
        );
      } catch (err) {
        logWarning('auth.profile_sync_failed', {
          detail: err?.message || 'unexpected_error',
        });
      }
    })();

    return () => {
      active = false;
    };
  }, [auth?.access, auth?.is_staff, auth?.roles]);

  const cartCount = useMemo(() => cart.reduce((sum, item) => sum + (item.qty ?? 0), 0), [cart]);
  const cartTotal = useMemo(
    () => cart.reduce((sum, item) => sum + (item.price ?? 0) * (item.qty ?? 0), 0),
    [cart]
  );

  const maxPrice = useMemo(
    () => products.reduce((max, item) => Math.max(max, item.price ?? 0), 0),
    [products]
  );

  const visibleProducts = useMemo(() => {
    let list = [...products];

    if (category !== 'Todos') {
      list = list.filter((item) => item.category === category);
    }

    list = list.filter((item) => (item.price ?? 0) <= priceLimit);

    if (sortBy === 'price-asc') list.sort((a, b) => (a.price ?? 0) - (b.price ?? 0));
    if (sortBy === 'price-desc') list.sort((a, b) => (b.price ?? 0) - (a.price ?? 0));
    if (sortBy === 'name-asc') list.sort((a, b) => (a.name ?? '').localeCompare(b.name ?? ''));

    return list;
  }, [products, category, sortBy, priceLimit]);

  useEffect(() => {
    if (window.location.pathname !== '/') return;

    const params = new URLSearchParams(window.location.search);
    if (category === 'Todos') params.delete('category');
    else params.set('category', category);

    if (sortBy === 'featured') params.delete('sort');
    else params.set('sort', sortBy);

    if (!maxPrice || priceLimit >= maxPrice) params.delete('price');
    else params.set('price', String(priceLimit));

    const query = params.toString();
    const nextUrl = query ? `/?${query}` : '/';
    window.history.replaceState({}, '', nextUrl);
  }, [category, sortBy, priceLimit, maxPrice]);

  useEffect(() => {
    const onPopState = () => {
      const next = readFiltersFromUrl();
      setCategory(next.category);
      setSortBy(next.sortBy);
      setPriceLimit((prev) => {
        if (next.price === 0 && maxPrice > 0) return maxPrice;
        if (next.price > 0 && maxPrice > 0) return Math.min(next.price, maxPrice);
        return prev;
      });
    };

    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [maxPrice]);

  useEffect(() => {
    safeWriteJson(FILTERS_STORAGE_KEY, { category, sortBy, price: priceLimit });
  }, [category, sortBy, priceLimit]);

  useEffect(() => {
    safeWriteJson(CART_STORAGE_KEY, cart);
  }, [cart]);

  useEffect(() => {
    if (!auth?.access) {
      safeWriteJson(AUTH_STORAGE_KEY, null);
      return;
    }
    safeWriteJson(AUTH_STORAGE_KEY, {
      access: auth.access,
      username: auth.username || '',
      is_staff: Boolean(auth.is_staff),
      roles: Array.isArray(auth.roles) ? auth.roles : [],
    });
  }, [auth]);

  const canManageCatalog = Boolean(
    auth?.is_staff || auth?.roles?.some((role) => ['admin', 'gestor', 'operador'].includes(role))
  );

  return (
    <Router>
      <div className="min-h-screen bg-gradient-to-b from-sand via-white to-sand/60">
        <StorefrontNavBar
          cartCount={cartCount}
          onCartToggle={() => setCartOpen((v) => !v)}
          isAuthenticated={Boolean(auth?.access)}
          isAdmin={canManageCatalog}
          onAuthToggle={() => setAuthOpen(true)}
          onLogout={handleLogout}
        />
        {sessionNotice && (
          <div className="border-b border-amber-200 bg-amber-50">
            <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2 text-sm text-amber-900 sm:px-6 lg:px-10">
              <span>{sessionNotice}</span>
              <button
                onClick={() => {
                  setSessionNotice('');
                  setAuthOpen(true);
                }}
                className="rounded-full border border-amber-300 bg-white px-3 py-1 text-xs font-semibold"
              >
                Entrar novamente
              </button>
            </div>
          </div>
        )}
        <main className="mx-auto max-w-6xl px-4 pb-16 pt-10 sm:px-6 lg:px-10">
          <Routes>
            <Route
              path="/"
              element={
                <div className="space-y-12">
                  <CatalogHero />
                  <CatalogProductGrid
                    products={visibleProducts}
                    loading={loading}
                    error={error}
                    category={category}
                    onCategoryChange={setCategory}
                    sortBy={sortBy}
                    onSortChange={setSortBy}
                    priceLimit={priceLimit}
                    onPriceLimitChange={setPriceLimit}
                    maxPrice={maxPrice}
                  />
                </div>
              }
            />
            <Route
              path="/produto/:id"
              element={<StorefrontProductDetailPage onAdd={handleAddToCart} />}
            />
            <Route path="/pagamento/retorno" element={<StorefrontPaymentReturnPage />} />
            <Route
              path="/minha-conta"
              element={
                <StorefrontAccountPage
                  auth={auth}
                  authFetch={authFetch}
                  onRequireLogin={() => setAuthOpen(true)}
                  onProfileUpdated={handleProfileUpdated}
                  onAccountDeleted={handleAccountDeleted}
                />
              }
            />
            <Route
              path="/checkout"
              element={
                <StorefrontCheckoutPage
                  cart={cart}
                  onIncrement={handleIncrement}
                  onDecrement={handleDecrement}
                  onRemove={handleRemove}
                  onOrderPlaced={handleOrderPlaced}
                  auth={auth}
                  authFetch={authFetch}
                  onRequireLogin={() => setAuthOpen(true)}
                />
              }
            />
            <Route
              path="/meus-pedidos"
              element={
                <StorefrontMyOrdersPage
                  auth={auth}
                  authFetch={authFetch}
                  onRequireLogin={() => setAuthOpen(true)}
                />
              }
            />
            <Route
              path="/meus-pedidos/:id"
              element={
                <StorefrontOrderDetailPage
                  auth={auth}
                  authFetch={authFetch}
                  onRequireLogin={() => setAuthOpen(true)}
                  onRepeatOrder={handleRepeatOrder}
                />
              }
            />
            <Route
              path="/gestao/produtos"
              element={
                <AdminProductsPage
                  auth={auth}
                  authFetch={authFetch}
                  onRequireLogin={() => setAuthOpen(true)}
                  onCatalogRefresh={() => loadCatalogProducts()}
                />
              }
            />
          </Routes>
        </main>
        <StorefrontCartDrawer
          open={cartOpen}
          items={cart}
          total={cartTotal}
          onClose={() => setCartOpen(false)}
          onIncrement={handleIncrement}
          onDecrement={handleDecrement}
          onRemove={handleRemove}
        />
        <StorefrontFooter />
        <AuthModal
          open={authOpen}
          onClose={() => setAuthOpen(false)}
          onLoginSuccess={handleLoginSuccess}
        />
      </div>
    </Router>
  );
}

export default App;
