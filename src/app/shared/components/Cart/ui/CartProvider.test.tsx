import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, useLocation, useNavigationType } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PublicShop } from '../../../api/account/types';
import { CART_STORAGE_KEY, CART_STORAGE_VERSION, CART_TTL_MS } from '../../../lib/cart/cart-constants';
import { useCart } from '../hooks/use-cart/use-cart';
import { CartProvider } from './CartProvider';

const NOW = 1_766_400_000_000;

const shop = {
  sellerAccountId: 'seller-1',
  shopSlug: 'bazar-del-sur-b7k2m9',
  shopName: 'Bazar del Sur',
};

const item = {
  productId: 'product-1',
  name: 'Zapatillas urbanas',
  unitPrice: 45999.5,
  currency: 'ARS',
  stock: 3,
};

const shopFixture: PublicShop = {
  sellerAccountId: 'seller-1',
  slug: 'bazar-del-sur',
  publicId: 'b7k2m9',
  name: 'Bazar del Sur',
  description: null,
  headerBackground: '#f8f6f3',
  headerBorder: '#3f3a35',
  primary: '#5b544e',
  accent: '#bd7228',
  componentBorder: '#d9d3cd',
  logo: null,
};

function buildStoredCart(overrides: Record<string, unknown> = {}) {
  return {
    sellerAccountId: 'seller-1',
    shopSlug: 'bazar-del-sur-b7k2m9',
    shopName: 'Bazar del Sur',
    items: [{ ...item, quantity: 1 }],
    updatedAt: NOW - 1000,
    ...overrides,
  };
}

function seedStorage(carts: ReturnType<typeof buildStoredCart>[]) {
  localStorage.setItem(
    CART_STORAGE_KEY,
    JSON.stringify({ version: CART_STORAGE_VERSION, carts }),
  );
}

function CartProbe() {
  const {
    carts,
    target,
    activeCart,
    cartCount,
    unitCount,
    isOpen,
    addItem,
    incrementItem,
    decrementItem,
    removeItem,
    removeCart,
    openCart,
    closeCart,
  } = useCart();

  return (
    <div>
      <p data-testid="carts">
        {JSON.stringify(
          carts.map((cart) => ({
            id: cart.sellerAccountId,
            items: cart.items.map((entry) => [entry.productId, entry.quantity]),
            updatedAt: cart.updatedAt,
          })),
        )}
      </p>
      <p data-testid="summary">{`${String(cartCount)}|${String(isOpen)}`}</p>
      <p data-testid="target">
        {target.mode === 'shop'
          ? `shop|${target.shopSlug ?? ''}|${target.sellerAccountId ?? ''}`
          : 'global'}
      </p>
      <p data-testid="units">{String(unitCount)}</p>
      <p data-testid="active">{activeCart?.sellerAccountId ?? ''}</p>
      <button type="button" onClick={() => addItem(shop, item, 1)}>
        add
      </button>
      <button
        type="button"
        onClick={() =>
          addItem(
            { sellerAccountId: 'seller-2', shopSlug: 'otra-abc123', shopName: 'Otra' },
            { ...item, productId: 'product-2' },
            1,
          )
        }
      >
        add-second
      </button>
      <button type="button" onClick={() => incrementItem('seller-1', 'product-1')}>
        increment
      </button>
      <button type="button" onClick={() => decrementItem('seller-1', 'product-1')}>
        decrement
      </button>
      <button type="button" onClick={() => removeItem('seller-2', 'product-2')}>
        remove-item
      </button>
      <button type="button" onClick={() => removeCart('seller-1')}>
        remove-cart
      </button>
      <button type="button" onClick={openCart}>
        open
      </button>
      <button type="button" onClick={closeCart}>
        close
      </button>
    </div>
  );
}

function LocationProbe() {
  const location = useLocation();
  const navigationType = useNavigationType();

  return (
    <p data-testid="location">{`${location.pathname}${location.search}|${navigationType}`}</p>
  );
}

function renderProvider(
  initialEntry = '/',
  currentShop: PublicShop | null = null,
) {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <CartProvider currentShop={currentShop}>
        <CartProbe />
      </CartProvider>
      <LocationProbe />
    </MemoryRouter>,
  );
}

function renderedCarts() {
  return JSON.parse(screen.getByTestId('carts').textContent ?? '[]') as Array<{
    id: string;
    items: Array<[string, number]>;
    updatedAt: number;
  }>;
}

describe('CartProvider', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('hydrates from localStorage and drops invalid or expired carts', () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    seedStorage([
      buildStoredCart({ updatedAt: NOW - 1000 }),
      buildStoredCart({ sellerAccountId: 'expired', updatedAt: NOW - CART_TTL_MS }),
    ]);

    renderProvider();

    expect(renderedCarts()).toHaveLength(1);
    expect(renderedCarts()[0]?.id).toBe('seller-1');
    expect(screen.getByTestId('summary')).toHaveTextContent('1|false');
  });

  it('starts from an empty state when storage cannot be read', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });

    renderProvider();

    expect(renderedCarts()).toEqual([]);
    expect(screen.getByTestId('summary')).toHaveTextContent('0|false');
  });

  it('persists every cart change to localStorage', () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    renderProvider();

    fireEvent.click(screen.getByRole('button', { name: 'add' }));

    const stored = JSON.parse(localStorage.getItem(CART_STORAGE_KEY) ?? '{}') as {
      version: number;
      carts: Array<{ sellerAccountId: string }>;
    };

    expect(stored.version).toBe(CART_STORAGE_VERSION);
    expect(stored.carts).toHaveLength(1);
    expect(stored.carts[0]?.sellerAccountId).toBe('seller-1');
    expect(renderedCarts()[0]?.updatedAt).toBe(NOW);
  });

  it('keeps working in memory when writing to storage fails', () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota exceeded');
    });
    renderProvider();

    expect(() =>
      fireEvent.click(screen.getByRole('button', { name: 'add' })),
    ).not.toThrow();
    expect(renderedCarts()).toHaveLength(1);
  });

  it('prunes expired carts with the timer when ttl elapses', () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    seedStorage([buildStoredCart({ updatedAt: NOW - 1000 })]);
    renderProvider();

    expect(renderedCarts()).toHaveLength(1);

    act(() => {
      vi.advanceTimersByTime(CART_TTL_MS - 1000);
    });

    expect(renderedCarts()).toHaveLength(0);
    expect(screen.getByTestId('summary')).toHaveTextContent('0|false');
  });

  it('prunes one cart at a time and reprograms the timer for the next expiry', () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    seedStorage([
      buildStoredCart({ updatedAt: NOW }),
      buildStoredCart({ sellerAccountId: 'seller-2', updatedAt: NOW + 5000 }),
    ]);
    renderProvider();

    act(() => {
      vi.advanceTimersByTime(CART_TTL_MS);
    });

    expect(renderedCarts().map((cart) => cart.id)).toEqual(['seller-2']);

    act(() => {
      vi.advanceTimersByTime(5000);
    });

    expect(renderedCarts()).toEqual([]);
  });

  it('reprograms the expiration timer when a cart is edited', () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    renderProvider();

    fireEvent.click(screen.getByRole('button', { name: 'add' }));

    act(() => {
      vi.advanceTimersByTime(CART_TTL_MS - 1000);
    });
    expect(renderedCarts()).toHaveLength(1);

    fireEvent.click(screen.getByRole('button', { name: 'increment' }));

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(renderedCarts()).toHaveLength(1);

    act(() => {
      vi.advanceTimersByTime(CART_TTL_MS - 1000);
    });
    expect(renderedCarts()).toHaveLength(0);
  });

  it('applies quantity and removal actions while preserving cart order', () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    renderProvider();

    fireEvent.click(screen.getByRole('button', { name: 'add' }));
    fireEvent.click(screen.getByRole('button', { name: 'add-second' }));
    fireEvent.click(screen.getByRole('button', { name: 'increment' }));

    expect(renderedCarts().map((cart) => cart.id)).toEqual(['seller-1', 'seller-2']);
    expect(renderedCarts()[0]?.items).toEqual([['product-1', 2]]);

    fireEvent.click(screen.getByRole('button', { name: 'decrement' }));
    expect(renderedCarts()[0]?.items).toEqual([['product-1', 1]]);

    fireEvent.click(screen.getByRole('button', { name: 'remove-item' }));
    expect(renderedCarts().map((cart) => cart.id)).toEqual(['seller-1']);

    fireEvent.click(screen.getByRole('button', { name: 'remove-cart' }));
    expect(renderedCarts()).toEqual([]);
  });

  it('opens and closes the sidebar state', () => {
    renderProvider();

    fireEvent.click(screen.getByRole('button', { name: 'open' }));
    expect(screen.getByTestId('summary')).toHaveTextContent('0|true');

    fireEvent.click(screen.getByRole('button', { name: 'close' }));
    expect(screen.getByTestId('summary')).toHaveTextContent('0|false');
  });

  it('exposes the number of carts as the global counter', () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    seedStorage([
      buildStoredCart({ updatedAt: NOW - 1000 }),
      buildStoredCart({ sellerAccountId: 'seller-2', updatedAt: NOW - 500 }),
    ]);
    renderProvider('/', null);

    expect(screen.getByTestId('target')).toHaveTextContent('global');
    expect(screen.getByTestId('summary')).toHaveTextContent('2|false');
    expect(screen.getByTestId('units')).toHaveTextContent('0');
    expect(screen.getByTestId('active')).toHaveTextContent('');
  });

  it('exposes the active shop cart and its unit count inside a shop', () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    seedStorage([
      buildStoredCart({
        updatedAt: NOW - 1000,
        items: [
          { ...item, productId: 'product-1', quantity: 2 },
          { ...item, productId: 'product-2', quantity: 3 },
        ],
      }),
    ]);
    renderProvider('/shop/bazar-del-sur-b7k2m9', shopFixture);

    expect(screen.getByTestId('target')).toHaveTextContent(
      'shop|bazar-del-sur-b7k2m9|seller-1',
    );
    expect(screen.getByTestId('active')).toHaveTextContent('seller-1');
    expect(screen.getByTestId('units')).toHaveTextContent('5');
    expect(screen.getByTestId('summary')).toHaveTextContent('1|false');
  });

  it('reports zero units when the active shop has no cart', () => {
    renderProvider('/shop/bazar-del-sur-b7k2m9', shopFixture);

    expect(screen.getByTestId('active')).toHaveTextContent('');
    expect(screen.getByTestId('units')).toHaveTextContent('0');
  });

  it('falls back to a stored cart matching the shop slug while the shop loads', () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    seedStorage([buildStoredCart({ updatedAt: NOW - 1000 })]);
    renderProvider('/shop/bazar-del-sur-b7k2m9', null);

    expect(screen.getByTestId('target')).toHaveTextContent(
      'shop|bazar-del-sur-b7k2m9|seller-1',
    );
    expect(screen.getByTestId('active')).toHaveTextContent('seller-1');
    expect(screen.getByTestId('units')).toHaveTextContent('1');
  });

  it('opens the sidebar when the shop URL carries cart=open and ignores it globally', () => {
    renderProvider('/shop/bazar-del-sur-b7k2m9?cart=open&name=mesa', null);
    expect(screen.getByTestId('summary')).toHaveTextContent('0|true');

    renderProvider('/?cart=open', null);
    expect(screen.getAllByTestId('summary')[1]).toHaveTextContent('0|false');
  });

  it('closes the sidebar by removing only the cart parameter with replace', () => {
    renderProvider('/shop/bazar-del-sur-b7k2m9?name=mesa&cart=open&page=2', null);

    expect(screen.getByTestId('summary')).toHaveTextContent('0|true');

    fireEvent.click(screen.getAllByRole('button', { name: 'close' })[0]);

    expect(screen.getByTestId('summary')).toHaveTextContent('0|false');
    expect(screen.getByTestId('location')).toHaveTextContent(
      '/shop/bazar-del-sur-b7k2m9?name=mesa&page=2|REPLACE',
    );
  });
});
