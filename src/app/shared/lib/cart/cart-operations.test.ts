import { describe, expect, it } from 'vitest';
import { CART_TTL_MS } from './cart-constants';
import type { ShopCart } from './cart-types';
import {
  addCartItem,
  decrementCartItem,
  getCartTotalsByCurrency,
  getCartUnitCount,
  incrementCartItem,
  pruneExpiredCarts,
  removeCart,
  removeCartItem,
  type CartItemSnapshot,
  type CartShop,
} from './cart-operations';

const NOW = 1_766_400_000_000;

const shop: CartShop = {
  sellerAccountId: 'seller-1',
  shopSlug: 'bazar-del-sur-b7k2m9',
  shopName: 'Bazar del Sur',
};

const item: CartItemSnapshot = {
  productId: 'product-1',
  name: 'Zapatillas urbanas',
  unitPrice: 45999.5,
  currency: 'ARS',
  stock: 3,
};

function buildCart(overrides: Partial<ShopCart> = {}): ShopCart {
  return {
    sellerAccountId: 'seller-1',
    shopSlug: 'bazar-del-sur-b7k2m9',
    shopName: 'Bazar del Sur',
    items: [{ ...item, quantity: 1 }],
    updatedAt: NOW - 1000,
    ...overrides,
  };
}

describe('addCartItem', () => {
  it('creates a cart for a new shop with the requested item', () => {
    const result = addCartItem([], shop, item, 2, NOW);

    expect(result).toEqual([
      {
        ...shop,
        items: [{ ...item, quantity: 2 }],
        updatedAt: NOW,
      },
    ]);
  });

  it('adds a new item to an existing shop cart and keeps the cart order', () => {
    const first = buildCart();
    const other = buildCart({ sellerAccountId: 'seller-2', shopName: 'Otra tienda' });
    const nextItem: CartItemSnapshot = {
      productId: 'product-2',
      name: 'Billetera',
      unitPrice: 18999,
      currency: 'ARS',
      stock: 5,
    };

    const result = addCartItem([first, other], shop, nextItem, 1, NOW);

    expect(result).toHaveLength(2);
    expect(result[0]?.sellerAccountId).toBe('seller-1');
    expect(result[1]).toBe(other);
    expect(result[0]?.updatedAt).toBe(NOW);
    expect(result[0]?.items).toEqual([
      { ...item, quantity: 1 },
      { ...nextItem, quantity: 1 },
    ]);
  });

  it('increments an existing line without duplicating it', () => {
    const carts = [buildCart()];

    const result = addCartItem(carts, shop, { ...item, stock: 5 }, 2, NOW);

    expect(result[0]?.items).toHaveLength(1);
    expect(result[0]?.items[0]).toEqual({ ...item, stock: 5, quantity: 3 });
    expect(result[0]?.updatedAt).toBe(NOW);
  });

  it('refreshes the product snapshot on an effective edit', () => {
    const carts = [buildCart()];
    const refreshed: CartItemSnapshot = {
      ...item,
      name: 'Zapatillas urbanas nuevas',
      unitPrice: 50000,
      currency: 'USD',
    };

    const result = addCartItem(carts, shop, refreshed, 1, NOW);

    expect(result[0]?.items[0]).toEqual({ ...refreshed, quantity: 2 });
  });

  it('rejects adding a product with zero stock', () => {
    const carts = [buildCart()];

    const result = addCartItem(carts, shop, { ...item, stock: 0 }, 1, NOW);

    expect(result).toBe(carts);
  });

  it('allows unlimited quantity when stock is null', () => {
    const carts = [buildCart({ items: [{ ...item, stock: null, quantity: 5 }] })];

    const result = addCartItem(carts, shop, { ...item, stock: null }, 10, NOW);

    expect(result[0]?.items[0]?.quantity).toBe(15);
  });

  it('caps the resulting quantity at the configured stock', () => {
    const carts = [buildCart({ items: [{ ...item, quantity: 2 }] })];

    const result = addCartItem(carts, shop, item, 5, NOW);

    expect(result[0]?.items[0]?.quantity).toBe(3);
    expect(result[0]?.updatedAt).toBe(NOW);
  });

  it('caps a brand new line at the configured stock', () => {
    const result = addCartItem([], shop, item, 10, NOW);

    expect(result[0]?.items[0]?.quantity).toBe(3);
  });

  it('returns the same array when the existing line already reached stock', () => {
    const carts = [buildCart({ items: [{ ...item, quantity: 3 }] })];

    const result = addCartItem(carts, shop, item, 1, NOW);

    expect(result).toBe(carts);
    expect(carts[0]?.updatedAt).toBe(NOW - 1000);
  });

  it('rejects invalid quantities without changing state', () => {
    const carts = [buildCart()];

    expect(addCartItem(carts, shop, item, 0, NOW)).toBe(carts);
    expect(addCartItem(carts, shop, item, -1, NOW)).toBe(carts);
    expect(addCartItem(carts, shop, item, 1.5, NOW)).toBe(carts);
    expect(addCartItem(carts, shop, item, Number.NaN, NOW)).toBe(carts);
  });

  it('does not update updatedAt when there is no effective change', () => {
    const carts = [buildCart({ items: [{ ...item, quantity: 3 }] })];

    const result = addCartItem(carts, shop, item, 3, NOW);

    expect(result).toBe(carts);
    expect(result[0]?.updatedAt).toBe(NOW - 1000);
  });
});

describe('incrementCartItem', () => {
  it('increments the quantity when below stock', () => {
    const carts = [buildCart({ items: [{ ...item, quantity: 1 }] })];

    const result = incrementCartItem(carts, 'seller-1', 'product-1', NOW);

    expect(result[0]?.items[0]?.quantity).toBe(2);
    expect(result[0]?.updatedAt).toBe(NOW);
  });

  it('blocks increments at the stock limit', () => {
    const carts = [buildCart({ items: [{ ...item, quantity: 3 }] })];

    const result = incrementCartItem(carts, 'seller-1', 'product-1', NOW);

    expect(result).toBe(carts);
  });

  it('blocks increments when stock is zero', () => {
    const carts = [buildCart({ items: [{ ...item, quantity: 1, stock: 0 }] })];

    const result = incrementCartItem(carts, 'seller-1', 'product-1', NOW);

    expect(result).toBe(carts);
  });

  it('allows increments when stock is null', () => {
    const carts = [buildCart({ items: [{ ...item, quantity: 10, stock: null }] })];

    const result = incrementCartItem(carts, 'seller-1', 'product-1', NOW);

    expect(result[0]?.items[0]?.quantity).toBe(11);
    expect(result[0]?.updatedAt).toBe(NOW);
  });

  it('returns the same array when the cart or item is missing', () => {
    const carts = [buildCart()];

    expect(incrementCartItem(carts, 'seller-2', 'product-1', NOW)).toBe(carts);
    expect(incrementCartItem(carts, 'seller-1', 'product-2', NOW)).toBe(carts);
  });
});

describe('decrementCartItem', () => {
  it('decrements a quantity above one', () => {
    const carts = [buildCart({ items: [{ ...item, quantity: 3 }] })];

    const result = decrementCartItem(carts, 'seller-1', 'product-1', NOW);

    expect(result[0]?.items[0]?.quantity).toBe(2);
    expect(result[0]?.updatedAt).toBe(NOW);
  });

  it('does not decrement below one', () => {
    const carts = [buildCart({ items: [{ ...item, quantity: 1 }] })];

    const result = decrementCartItem(carts, 'seller-1', 'product-1', NOW);

    expect(result).toBe(carts);
  });
});

describe('removeCartItem', () => {
  it('removes a middle item and refreshes updatedAt', () => {
    const carts = [
      buildCart({
        items: [
          { ...item, productId: 'product-1', quantity: 1 },
          { ...item, productId: 'product-2', quantity: 2 },
          { ...item, productId: 'product-3', quantity: 1 },
        ],
      }),
    ];

    const result = removeCartItem(carts, 'seller-1', 'product-2', NOW);

    expect(result[0]?.items.map((entry) => entry.productId)).toEqual([
      'product-1',
      'product-3',
    ]);
    expect(result[0]?.updatedAt).toBe(NOW);
  });

  it('discards the whole cart when removing the last item', () => {
    const other = buildCart({ sellerAccountId: 'seller-2', shopName: 'Otra tienda' });
    const carts = [buildCart(), other];

    const result = removeCartItem(carts, 'seller-1', 'product-1', NOW);

    expect(result).toEqual([other]);
  });

  it('returns the same array when the cart or item is missing', () => {
    const carts = [buildCart()];

    expect(removeCartItem(carts, 'seller-2', 'product-1', NOW)).toBe(carts);
    expect(removeCartItem(carts, 'seller-1', 'product-2', NOW)).toBe(carts);
  });
});

describe('removeCart', () => {
  it('removes only the matching shop card and preserves the rest', () => {
    const first = buildCart();
    const second = buildCart({ sellerAccountId: 'seller-2', shopName: 'Otra tienda' });
    const carts = [first, second];

    const result = removeCart(carts, 'seller-1');

    expect(result).toEqual([second]);
  });

  it('returns the same array when the cart does not exist', () => {
    const carts = [buildCart()];

    expect(removeCart(carts, 'seller-2')).toBe(carts);
  });
});

describe('pruneExpiredCarts', () => {
  it('keeps carts that expire right at the boundary and removes expired ones', () => {
    const alive = buildCart({ updatedAt: NOW - CART_TTL_MS + 1 });
    const expired = buildCart({ updatedAt: NOW - CART_TTL_MS });

    expect(pruneExpiredCarts([alive, expired], NOW)).toEqual([alive]);
  });

  it('prunes selectively and preserves the order of remaining carts', () => {
    const first = buildCart({ sellerAccountId: 'seller-1', updatedAt: NOW - 1000 });
    const second = buildCart({ sellerAccountId: 'seller-2', updatedAt: NOW - CART_TTL_MS - 1 });
    const third = buildCart({ sellerAccountId: 'seller-3', updatedAt: NOW - 2000 });

    const result = pruneExpiredCarts([first, second, third], NOW);

    expect(result.map((cart) => cart.sellerAccountId)).toEqual(['seller-1', 'seller-3']);
  });

  it('returns the same array when all carts are alive', () => {
    const carts = [buildCart({ updatedAt: NOW - 1000 })];

    expect(pruneExpiredCarts(carts, NOW)).toBe(carts);
  });
});

describe('getCartUnitCount', () => {
  it('sums the quantities of all items and returns zero for an empty cart', () => {
    const cart = buildCart({
      items: [
        { ...item, productId: 'product-1', quantity: 2 },
        { ...item, productId: 'product-2', quantity: 3 },
      ],
    });

    expect(getCartUnitCount(cart)).toBe(5);
    expect(getCartUnitCount(buildCart({ items: [] }))).toBe(0);
  });
});

describe('getCartTotalsByCurrency', () => {
  it('groups line totals by currency in order of first appearance', () => {
    const cart = buildCart({
      items: [
        { ...item, productId: 'product-1', unitPrice: 100.5, currency: 'ARS', quantity: 2 },
        { ...item, productId: 'product-2', unitPrice: 20, currency: 'USD', quantity: 1 },
        { ...item, productId: 'product-3', unitPrice: 50, currency: 'ARS', quantity: 3 },
        { ...item, productId: 'product-4', unitPrice: 5.5, currency: 'USD', quantity: 2 },
      ],
    });

    expect(getCartTotalsByCurrency(cart)).toEqual([
      { currency: 'ARS', total: 351 },
      { currency: 'USD', total: 31 },
    ]);
  });

  it('returns an empty list for a cart without items', () => {
    expect(getCartTotalsByCurrency(buildCart({ items: [] }))).toEqual([]);
  });
});
