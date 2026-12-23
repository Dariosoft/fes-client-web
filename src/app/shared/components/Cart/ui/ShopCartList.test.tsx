import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useLocation } from 'react-router-dom';
import type { PublicShop } from '../../../api/account/types';
import { CART_STORAGE_KEY, CART_STORAGE_VERSION } from '../../../lib/cart/cart-constants';
import type { CartItem, ShopCart } from '../../../lib/cart/cart-types';
import { renderWithCart } from '../../../../../test/render-with-cart';
import { ShopCartList } from './ShopCartList';

const shop: PublicShop = {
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

const items: CartItem[] = [
  {
    productId: 'product-1',
    name: 'Zapatillas urbanas',
    unitPrice: 1000,
    currency: 'ARS',
    quantity: 2,
    stock: 5,
  },
  {
    productId: 'product-2',
    name: 'Billetera',
    unitPrice: 20,
    currency: 'USD',
    quantity: 1,
    stock: 5,
  },
];

function buildCart(overrides: Partial<ShopCart> = {}): ShopCart {
  return {
    sellerAccountId: 'seller-1',
    shopSlug: 'bazar-del-sur-b7k2m9',
    shopName: 'Bazar del Sur',
    items,
    updatedAt: Date.now(),
    ...overrides,
  };
}

function storedCart(cart: ShopCart): Record<string, string> {
  return {
    [CART_STORAGE_KEY]: JSON.stringify({ version: CART_STORAGE_VERSION, carts: [cart] }),
  };
}

function LocationProbe() {
  const location = useLocation();

  return <p data-testid="location">{`${location.pathname}${location.search}`}</p>;
}

function renderList(
  onRemoveRequest = vi.fn(),
  cart: ShopCart | null = buildCart(),
) {
  return renderWithCart(
    <>
      <ShopCartList onRemoveRequest={onRemoveRequest} />
      <LocationProbe />
    </>,
    {
      initialEntries: ['/shop/bazar-del-sur-b7k2m9'],
      currentShop: shop,
      initialStorage: cart === null ? undefined : storedCart(cart),
    },
  );
}

describe('ShopCartList', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('shows the empty state when the shop has no cart', () => {
    renderList(vi.fn(), null);

    expect(screen.getByText('Tu carrito de esta tienda está vacío')).toBeInTheDocument();
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Continuar la compra' })).not.toBeInTheDocument();
  });

  it('renders the shop items with their totals', () => {
    renderList();

    const list = screen.getByRole('list');

    expect(within(list).getAllByRole('listitem')).toHaveLength(2);
    expect(screen.getByText('Zapatillas urbanas')).toBeInTheDocument();
    expect(screen.getByText('Billetera')).toBeInTheDocument();
    expect(screen.getByText('Total en ARS')).toBeInTheDocument();
    expect(screen.getByText('Total en USD')).toBeInTheDocument();
  });

  it('lists items with a subtle divider and without card borders or extra background', () => {
    renderList();

    const list = screen.getByRole('list');

    expect(list).toHaveClass('divide-y', 'divide-border/60');
    expect(screen.queryByRole('button', { name: 'Continuar la compra' })).not.toBeInTheDocument();

    const item = screen.getByText('Zapatillas urbanas').closest('li');

    expect(item).not.toBeNull();
    expect(item).not.toHaveClass('rounded-2xl', 'border-2', 'bg-background');
  });

  it('propagates item removal requests with the shop account id', () => {
    const onRemoveRequest = vi.fn();
    renderList(onRemoveRequest);

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Quitar Zapatillas urbanas del carrito',
      }),
    );

    expect(onRemoveRequest).toHaveBeenCalledWith('seller-1', items[0]);
  });
});
