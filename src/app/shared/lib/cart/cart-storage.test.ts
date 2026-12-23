import { afterEach, describe, expect, it, vi } from 'vitest';
import { CART_STORAGE_KEY, CART_STORAGE_VERSION, CART_TTL_MS } from './cart-constants';
import { readCartStorage, writeCartStorage } from './cart-storage';
import type { CartStorage, ShopCart } from './cart-types';

const NOW = Date.now();

function createStorage(initial: Record<string, string> = {}) {
  const entries = new Map<string, string>(Object.entries(initial));

  return {
    getItem: vi.fn((key: string) => entries.get(key) ?? null),
    setItem: vi.fn((key: string, value: string) => {
      entries.set(key, value);
    }),
  };
}

function buildCart(overrides: Partial<ShopCart> = {}): ShopCart {
  return {
    sellerAccountId: 'seller-1',
    shopSlug: 'bazar-del-sur-b7k2m9',
    shopName: 'Bazar del Sur',
    items: [
      {
        productId: 'product-1',
        name: 'Zapatillas urbanas',
        unitPrice: 45999.5,
        currency: 'ARS',
        quantity: 2,
        stock: 3,
      },
    ],
    updatedAt: NOW - 1000,
    ...overrides,
  };
}

function createEmptyStorage(): CartStorage {
  return { version: CART_STORAGE_VERSION, carts: [] };
}

describe('cart storage', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('returns an empty storage when the key is missing', () => {
    const storage = createStorage();

    expect(readCartStorage(storage)).toEqual(createEmptyStorage());
  });

  it('returns an empty storage when the JSON is corrupt', () => {
    const storage = createStorage({ [CART_STORAGE_KEY]: '{not-json' });

    expect(readCartStorage(storage)).toEqual(createEmptyStorage());
  });

  it('discards storage with an unsupported version or non-array carts', () => {
    const wrongVersion = createStorage({
      [CART_STORAGE_KEY]: JSON.stringify({ version: 2, carts: [buildCart()] }),
    });
    const wrongCarts = createStorage({
      [CART_STORAGE_KEY]: JSON.stringify({ version: 1, carts: {} }),
    });

    expect(readCartStorage(wrongVersion)).toEqual(createEmptyStorage());
    expect(readCartStorage(wrongCarts)).toEqual(createEmptyStorage());
  });

  it('discards invalid carts and invalid items while keeping valid ones', () => {
    const storage = createStorage({
      [CART_STORAGE_KEY]: JSON.stringify({
        version: 1,
        carts: [
          buildCart(),
          buildCart({ sellerAccountId: '' }),
          buildCart({ shopSlug: '' }),
          buildCart({ shopName: '' }),
          buildCart({ updatedAt: 0 }),
          buildCart({ updatedAt: Number.POSITIVE_INFINITY }),
          { ...buildCart(), items: 'not-an-array' },
          {
            ...buildCart(),
            sellerAccountId: 'seller-2',
            items: [
              { ...buildCart().items[0], productId: '' },
              { ...buildCart().items[0], name: '' },
              { ...buildCart().items[0], currency: '' },
              { ...buildCart().items[0], unitPrice: -1 },
              { ...buildCart().items[0], unitPrice: Number.POSITIVE_INFINITY },
              { ...buildCart().items[0], quantity: 0 },
              { ...buildCart().items[0], quantity: 1.5 },
              { ...buildCart().items[0], stock: -1 },
              { ...buildCart().items[0], stock: 1.5 },
            ],
          },
          {
            ...buildCart(),
            sellerAccountId: 'seller-3',
            items: [
              { ...buildCart().items[0], productId: 'product-2', stock: null },
              { ...buildCart().items[0], productId: '' },
            ],
          },
        ],
      }),
    });

    const result = readCartStorage(storage);

    expect(result.version).toBe(1);
    expect(result.carts).toHaveLength(2);
    expect(result.carts[0]?.sellerAccountId).toBe('seller-1');
    expect(result.carts[1]).toEqual({
      ...buildCart(),
      sellerAccountId: 'seller-3',
      items: [{ ...buildCart().items[0], productId: 'product-2', stock: null }],
    });
  });

  it('prunes expired carts when reading', () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    const storage = createStorage({
      [CART_STORAGE_KEY]: JSON.stringify({
        version: 1,
        carts: [
          buildCart({ sellerAccountId: 'alive', updatedAt: NOW - CART_TTL_MS + 1 }),
          buildCart({ sellerAccountId: 'expired', updatedAt: NOW - CART_TTL_MS }),
        ],
      }),
    });

    const result = readCartStorage(storage);

    expect(result.carts.map((cart) => cart.sellerAccountId)).toEqual(['alive']);
  });

  it('writes the serialized storage under the versioned key', () => {
    const storage = createStorage();
    const data: CartStorage = { version: 1, carts: [buildCart()] };

    writeCartStorage(storage, data);

    expect(storage.setItem).toHaveBeenCalledWith(CART_STORAGE_KEY, JSON.stringify(data));
  });

  it('returns empty storage when reading throws', () => {
    const storage = {
      getItem: vi.fn(() => {
        throw new Error('storage blocked');
      }),
      setItem: vi.fn(),
    };

    expect(readCartStorage(storage)).toEqual(createEmptyStorage());
  });

  it('ignores write failures', () => {
    const storage = {
      getItem: vi.fn(() => null),
      setItem: vi.fn(() => {
        throw new Error('quota exceeded');
      }),
    };

    expect(() =>
      writeCartStorage(storage, { version: 1, carts: [buildCart()] }),
    ).not.toThrow();
  });
});
