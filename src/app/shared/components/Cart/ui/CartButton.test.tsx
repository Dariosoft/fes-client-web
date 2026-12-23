import { fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { PublicShop } from '../../../api/account/types';
import { CART_STORAGE_KEY, CART_STORAGE_VERSION } from '../../../lib/cart/cart-constants';
import type { ShopCart } from '../../../lib/cart/cart-types';
import { renderWithCart } from '../../../../../test/render-with-cart';
import { useCart } from '../hooks/use-cart/use-cart';
import { CartButton } from './CartButton';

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
        stock: 5,
      },
    ],
    updatedAt: Date.now(),
    ...overrides,
  };
}

function storedCarts(carts: ShopCart[]): Record<string, string> {
  return {
    [CART_STORAGE_KEY]: JSON.stringify({ version: CART_STORAGE_VERSION, carts }),
  };
}

function OpenProbe() {
  const { isOpen } = useCart();

  return <p data-testid="open">{String(isOpen)}</p>;
}

describe('CartButton', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('renders the shopping cart icon with the badge colors', () => {
    const { container } = renderWithCart(<CartButton />);
    const icon = container.querySelector('svg');
    const badge = screen.getByText('0');

    expect(icon).toHaveAttribute('aria-hidden', 'true');
    expect(icon).toHaveClass('size-7');
    expect(badge).toHaveAttribute('aria-hidden', 'true');
    expect(badge).toHaveClass('bg-accent', 'text-on-accent', 'cart-badge-pop');
    expect(screen.getByRole('button')).toHaveClass('size-11', 'text-accent', 'bg-transparent');
  });

  it('shows the number of carts in global views', () => {
    renderWithCart(<CartButton />, {
      initialStorage: storedCarts([
        buildCart(),
        buildCart({ sellerAccountId: 'seller-2', shopSlug: 'otra-abc123' }),
      ]),
    });

    expect(screen.getByRole('button', { name: 'Abrir carrito, 2 carritos' })).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();
  });

  it('shows the sum of units inside a shop', () => {
    renderWithCart(<CartButton />, {
      initialEntries: ['/shop/bazar-del-sur-b7k2m9'],
      currentShop: shop,
      initialStorage: storedCarts([
        buildCart({
          items: [
            {
              productId: 'product-1',
              name: 'Zapatillas urbanas',
              unitPrice: 45999.5,
              currency: 'ARS',
              quantity: 2,
              stock: 5,
            },
            {
              productId: 'product-2',
              name: 'Billetera',
              unitPrice: 18999,
              currency: 'ARS',
              quantity: 1,
              stock: 5,
            },
          ],
        }),
      ]),
    });

    expect(
      screen.getByRole('button', { name: 'Abrir carrito, 3 unidades en esta tienda' }),
    ).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
  });

  it('shows zero when there are no carts or units', () => {
    renderWithCart(<CartButton />);

    expect(screen.getByRole('button', { name: 'Abrir carrito, 0 carritos' })).toBeInTheDocument();
    expect(screen.getByText('0')).toBeInTheDocument();
  });

  it('shows zero units in a shop without a cart', () => {
    renderWithCart(<CartButton />, {
      initialEntries: ['/shop/bazar-del-sur-b7k2m9'],
      currentShop: shop,
    });

    expect(
      screen.getByRole('button', { name: 'Abrir carrito, 0 unidades en esta tienda' }),
    ).toBeInTheDocument();
    expect(screen.getByText('0')).toBeInTheDocument();
  });

  it('opens the cart sidebar when clicked', () => {
    renderWithCart(
      <>
        <CartButton />
        <OpenProbe />
      </>,
    );

    expect(screen.getByTestId('open')).toHaveTextContent('false');

    fireEvent.click(screen.getByRole('button', { name: /Abrir carrito/ }));

    expect(screen.getByTestId('open')).toHaveTextContent('true');
  });
});
