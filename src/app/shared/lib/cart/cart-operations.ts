import { CART_TTL_MS } from './cart-constants';
import type { CartCurrencyTotal, CartItem, ShopCart } from './cart-types';

export type CartShop = Pick<ShopCart, 'sellerAccountId' | 'shopSlug' | 'shopName'>;
export type CartItemSnapshot = Omit<CartItem, 'quantity'>;

export function pruneExpiredCarts(carts: ShopCart[], now: number): ShopCart[] {
  const alive = carts.filter((cart) => now - cart.updatedAt < CART_TTL_MS);

  return alive.length === carts.length ? carts : alive;
}

function toCartItem(item: CartItemSnapshot, quantity: number): CartItem {
  return {
    productId: item.productId,
    name: item.name,
    unitPrice: item.unitPrice,
    currency: item.currency,
    quantity,
    stock: item.stock,
  };
}

function addItemToCart(
  cart: ShopCart,
  item: CartItemSnapshot,
  quantity: number,
  now: number,
): ShopCart | null {
  const itemIndex = cart.items.findIndex((entry) => entry.productId === item.productId);
  const existing = itemIndex === -1 ? null : cart.items[itemIndex];

  if (existing !== null && item.stock !== null && existing.quantity >= item.stock) {
    return null;
  }

  const requestedQuantity = (existing?.quantity ?? 0) + quantity;
  const nextQuantity =
    item.stock === null ? requestedQuantity : Math.min(requestedQuantity, item.stock);

  if (existing !== null && nextQuantity <= existing.quantity) {
    return null;
  }

  const nextItem = toCartItem(item, nextQuantity);
  const nextItems =
    existing === null
      ? [...cart.items, nextItem]
      : cart.items.map((entry, index) => (index === itemIndex ? nextItem : entry));

  return { ...cart, items: nextItems, updatedAt: now };
}

export function addCartItem(
  carts: ShopCart[],
  shop: CartShop,
  item: CartItemSnapshot,
  quantity: number,
  now: number,
): ShopCart[] {
  if (!Number.isInteger(quantity) || quantity < 1) {
    return carts;
  }

  if (item.stock !== null && item.stock <= 0) {
    return carts;
  }

  const cartIndex = carts.findIndex(
    (cart) => cart.sellerAccountId === shop.sellerAccountId,
  );

  if (cartIndex === -1) {
    const created: ShopCart = {
      sellerAccountId: shop.sellerAccountId,
      shopSlug: shop.shopSlug,
      shopName: shop.shopName,
      items: [],
      updatedAt: now,
    };
    const nextCart = addItemToCart(created, item, quantity, now);

    if (nextCart === null) {
      return carts;
    }

    return [...carts, nextCart];
  }

  const currentCart = carts[cartIndex];
  const nextCart = addItemToCart(currentCart, item, quantity, now);

  if (nextCart === null) {
    return carts;
  }

  return replaceCartAt(carts, cartIndex, nextCart);
}

function replaceCartAt(
  carts: ShopCart[],
  cartIndex: number,
  nextCart: ShopCart,
): ShopCart[] {
  return carts.map((cart, index) => (index === cartIndex ? nextCart : cart));
}

function updateCartItemQuantity(
  carts: ShopCart[],
  sellerAccountId: string,
  productId: string,
  now: number,
  resolveQuantity: (item: CartItem) => number | null,
): ShopCart[] {
  const cartIndex = carts.findIndex((cart) => cart.sellerAccountId === sellerAccountId);

  if (cartIndex === -1) {
    return carts;
  }

  const cart = carts[cartIndex];
  const itemIndex = cart.items.findIndex((item) => item.productId === productId);

  if (itemIndex === -1) {
    return carts;
  }

  const item = cart.items[itemIndex];
  const nextQuantity = resolveQuantity(item);

  if (nextQuantity === null || nextQuantity === item.quantity) {
    return carts;
  }

  const nextItems = cart.items.map((entry, index) =>
    index === itemIndex ? { ...entry, quantity: nextQuantity } : entry,
  );

  return replaceCartAt(carts, cartIndex, { ...cart, items: nextItems, updatedAt: now });
}

export function incrementCartItem(
  carts: ShopCart[],
  sellerAccountId: string,
  productId: string,
  now: number,
): ShopCart[] {
  return updateCartItemQuantity(carts, sellerAccountId, productId, now, (item) => {
    if (item.stock === null) {
      return item.quantity + 1;
    }

    if (item.stock <= 0 || item.quantity >= item.stock) {
      return null;
    }

    return item.quantity + 1;
  });
}

export function decrementCartItem(
  carts: ShopCart[],
  sellerAccountId: string,
  productId: string,
  now: number,
): ShopCart[] {
  return updateCartItemQuantity(carts, sellerAccountId, productId, now, (item) =>
    item.quantity > 1 ? item.quantity - 1 : null,
  );
}

export function removeCartItem(
  carts: ShopCart[],
  sellerAccountId: string,
  productId: string,
  now: number,
): ShopCart[] {
  const cartIndex = carts.findIndex((cart) => cart.sellerAccountId === sellerAccountId);

  if (cartIndex === -1) {
    return carts;
  }

  const cart = carts[cartIndex];

  if (!cart.items.some((item) => item.productId === productId)) {
    return carts;
  }

  const nextItems = cart.items.filter((item) => item.productId !== productId);

  if (nextItems.length === 0) {
    return carts.filter((_cart, index) => index !== cartIndex);
  }

  return replaceCartAt(carts, cartIndex, { ...cart, items: nextItems, updatedAt: now });
}

export function removeCart(carts: ShopCart[], sellerAccountId: string): ShopCart[] {
  const nextCarts = carts.filter((cart) => cart.sellerAccountId !== sellerAccountId);

  return nextCarts.length === carts.length ? carts : nextCarts;
}

export function getCartUnitCount(cart: ShopCart): number {
  return cart.items.reduce((total, item) => total + item.quantity, 0);
}

export function getCartTotalsByCurrency(cart: ShopCart): CartCurrencyTotal[] {
  const totals = new Map<string, number>();

  for (const item of cart.items) {
    const lineTotal = item.unitPrice * item.quantity;
    totals.set(item.currency, (totals.get(item.currency) ?? 0) + lineTotal);
  }

  return Array.from(totals, ([currency, total]) => ({ currency, total }));
}
