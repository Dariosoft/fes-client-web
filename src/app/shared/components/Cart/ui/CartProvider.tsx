import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import type { PublicShop } from '../../../api/account/types';
import { CART_STORAGE_VERSION, CART_TTL_MS } from '../../../lib/cart/cart-constants';
import {
  addCartItem,
  decrementCartItem,
  getCartUnitCount,
  incrementCartItem,
  pruneExpiredCarts,
  removeCart,
  removeCartItem,
  type CartItemSnapshot,
  type CartShop,
} from '../../../lib/cart/cart-operations';
import { resolveCartRouteTarget } from '../../../lib/cart/cart-route-target';
import { readCartStorage, writeCartStorage } from '../../../lib/cart/cart-storage';
import type { CartRouteTarget, ShopCart } from '../../../lib/cart/cart-types';
import { CartProviderContext, type CartContextValue } from '../CartProviderContext';

type CartProviderProps = {
  currentShop: PublicShop | null;
  children: ReactNode;
};

function readInitialCarts(): ShopCart[] {
  try {
    return readCartStorage(localStorage).carts;
  } catch {
    return [];
  }
}

function persistCarts(carts: ShopCart[]): void {
  try {
    writeCartStorage(localStorage, { version: CART_STORAGE_VERSION, carts });
  } catch {
    return;
  }
}

function getNextExpiry(carts: ShopCart[]): number | null {
  if (carts.length === 0) {
    return null;
  }

  return carts.reduce(
    (earliest, cart) => Math.min(earliest, cart.updatedAt + CART_TTL_MS),
    Number.POSITIVE_INFINITY,
  );
}

function resolveSellerAccountId(
  routeTarget: CartRouteTarget,
  currentShop: PublicShop | null,
  carts: ShopCart[],
): string | null {
  if (routeTarget.mode !== 'shop') {
    return null;
  }

  if (currentShop !== null) {
    return currentShop.sellerAccountId;
  }

  return (
    carts.find((cart) => cart.shopSlug === routeTarget.shopSlug)?.sellerAccountId ?? null
  );
}

export function CartProvider({ currentShop, children }: CartProviderProps) {
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [carts, setCarts] = useState<ShopCart[]>(readInitialCarts);
  const [isManuallyOpen, setIsManuallyOpen] = useState(false);

  useEffect(() => {
    persistCarts(carts);
  }, [carts]);

  useEffect(() => {
    const nextExpiry = getNextExpiry(carts);

    if (nextExpiry === null) {
      return;
    }

    const delay = Math.max(0, nextExpiry - Date.now());
    const timeout = setTimeout(() => {
      setCarts((current) => pruneExpiredCarts(current, Date.now()));
    }, delay);

    return () => {
      clearTimeout(timeout);
    };
  }, [carts]);

  const routeTarget = useMemo(
    () => resolveCartRouteTarget(location.pathname),
    [location.pathname],
  );
  const sellerAccountId = resolveSellerAccountId(routeTarget, currentShop, carts);
  const target = useMemo<CartRouteTarget>(
    () =>
      routeTarget.mode === 'shop'
        ? { mode: 'shop', shopSlug: routeTarget.shopSlug, sellerAccountId }
        : routeTarget,
    [routeTarget, sellerAccountId],
  );
  const activeCart = useMemo(() => {
    if (target.mode !== 'shop' || target.sellerAccountId === null) {
      return null;
    }

    return (
      carts.find((cart) => cart.sellerAccountId === target.sellerAccountId) ?? null
    );
  }, [target, carts]);
  const cartCount = carts.length;
  const unitCount =
    target.mode === 'shop' && activeCart !== null ? getCartUnitCount(activeCart) : 0;

  const cartParam = searchParams.get('cart');
  const isOpen = isManuallyOpen || (target.mode === 'shop' && cartParam === 'open');

  const addItem = useCallback(
    (shop: CartShop, item: CartItemSnapshot, quantity: number) => {
      const now = Date.now();
      setCarts((current) => addCartItem(current, shop, item, quantity, now));
    },
    [],
  );

  const incrementItem = useCallback((sellerAccountIdValue: string, productId: string) => {
    const now = Date.now();
    setCarts((current) =>
      incrementCartItem(current, sellerAccountIdValue, productId, now),
    );
  }, []);

  const decrementItem = useCallback((sellerAccountIdValue: string, productId: string) => {
    const now = Date.now();
    setCarts((current) =>
      decrementCartItem(current, sellerAccountIdValue, productId, now),
    );
  }, []);

  const removeItem = useCallback((sellerAccountIdValue: string, productId: string) => {
    const now = Date.now();
    setCarts((current) =>
      removeCartItem(current, sellerAccountIdValue, productId, now),
    );
  }, []);

  const removeCartAction = useCallback((sellerAccountIdValue: string) => {
    setCarts((current) => removeCart(current, sellerAccountIdValue));
  }, []);

  const openCart = useCallback(() => {
    setIsManuallyOpen(true);
  }, []);

  const closeCart = useCallback(() => {
    setIsManuallyOpen(false);

    if (!searchParams.has('cart')) {
      return;
    }

    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('cart');
    void setSearchParams(nextParams, { replace: true });
  }, [searchParams, setSearchParams]);

  const value = useMemo<CartContextValue>(
    () => ({
      carts,
      target,
      currentShopName: currentShop?.name ?? null,
      activeCart,
      isOpen,
      cartCount,
      unitCount,
      addItem,
      incrementItem,
      decrementItem,
      removeItem,
      removeCart: removeCartAction,
      openCart,
      closeCart,
    }),
    [
      carts,
      target,
      currentShop?.name,
      activeCart,
      isOpen,
      cartCount,
      unitCount,
      addItem,
      incrementItem,
      decrementItem,
      removeItem,
      removeCartAction,
      openCart,
      closeCart,
    ],
  );

  return (
    <CartProviderContext.Provider value={value}>{children}</CartProviderContext.Provider>
  );
}
