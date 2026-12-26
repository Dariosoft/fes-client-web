import { CART_STORAGE_KEY, CART_STORAGE_VERSION } from './cart-constants';
import { pruneExpiredCarts } from './cart-operations';
import type { CartItem, CartStorage, ShopCart } from './cart-types';

type CartStorageLike = Pick<Storage, 'getItem' | 'setItem'>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0;
}

function isCartItem(value: unknown): value is CartItem {
  if (!isRecord(value)) {
    return false;
  }

  return (
    isNonEmptyString(value.productId) &&
    isNonEmptyString(value.name) &&
    typeof value.unitPrice === 'number' &&
    Number.isFinite(value.unitPrice) &&
    value.unitPrice >= 0 &&
    isNonEmptyString(value.currency) &&
    typeof value.quantity === 'number' &&
    Number.isInteger(value.quantity) &&
    value.quantity >= 1 &&
    (value.stock === null ||
      (typeof value.stock === 'number' &&
        Number.isInteger(value.stock) &&
        value.stock >= 0))
  );
}

function readCart(value: unknown): ShopCart | null {
  if (!isRecord(value)) {
    return null;
  }

  if (
    !isNonEmptyString(value.sellerAccountId) ||
    !isNonEmptyString(value.shopSlug) ||
    !isNonEmptyString(value.shopName) ||
    !Array.isArray(value.items) ||
    typeof value.updatedAt !== 'number' ||
    !Number.isFinite(value.updatedAt) ||
    value.updatedAt <= 0
  ) {
    return null;
  }

  const items = value.items.filter(isCartItem);

  if (items.length === 0) {
    return null;
  }

  return {
    sellerAccountId: value.sellerAccountId,
    shopSlug: value.shopSlug,
    shopName: value.shopName,
    items,
    updatedAt: value.updatedAt,
  };
}

function createEmptyStorage(): CartStorage {
  return { version: CART_STORAGE_VERSION, carts: [] };
}

export function readCartStorage(storage: CartStorageLike): CartStorage {
  let raw: string | null;

  try {
    raw = storage.getItem(CART_STORAGE_KEY);
  } catch {
    return createEmptyStorage();
  }

  if (raw === null) {
    return createEmptyStorage();
  }

  let parsed: unknown;

  try {
    parsed = JSON.parse(raw);
  } catch {
    return createEmptyStorage();
  }

  if (
    !isRecord(parsed) ||
    parsed.version !== CART_STORAGE_VERSION ||
    !Array.isArray(parsed.carts)
  ) {
    return createEmptyStorage();
  }

  const carts = parsed.carts
    .map(readCart)
    .filter((cart): cart is ShopCart => cart !== null);

  return {
    version: CART_STORAGE_VERSION,
    carts: pruneExpiredCarts(carts, Date.now()),
  };
}

export function writeCartStorage(storage: CartStorageLike, data: CartStorage): void {
  try {
    storage.setItem(CART_STORAGE_KEY, JSON.stringify(data));
  } catch {
    return;
  }
}
