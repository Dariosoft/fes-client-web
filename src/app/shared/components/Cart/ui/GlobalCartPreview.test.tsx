import { fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useLocation } from 'react-router-dom';
import type { ShopCart } from '../../../lib/cart/cart-types';
import { renderWithCart } from '../../../../../test/render-with-cart';
import { GlobalCartPreview } from './GlobalCartPreview';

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

function LocationProbe() {
  const location = useLocation();

  return <p data-testid="location">{`${location.pathname}${location.search}`}</p>;
}

function renderPreview(
  cart = buildCart(),
  onRemoveRequest = vi.fn(),
  openCart = vi.fn(),
) {
  return renderWithCart(
    <>
      <ul>
        <GlobalCartPreview
          cart={cart}
          openCart={openCart}
          onRemoveRequest={onRemoveRequest}
        />
      </ul>
      <LocationProbe />
    </>,
  );
}

describe('GlobalCartPreview', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('shows shop name, units and per-currency totals', () => {
    const cart = buildCart({
      items: [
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
      ],
    });
    renderPreview(cart);

    expect(screen.getByText('Bazar del Sur')).toBeInTheDocument();
    expect(screen.getByText('3 unidades')).toBeInTheDocument();
    expect(screen.getByText('Total en ARS')).toBeInTheDocument();
    expect(screen.getByText('Total en USD')).toBeInTheDocument();
    expect(screen.getByText(/\$\s2\.000,00/)).toBeInTheDocument();
    expect(screen.getByText(/US\$\s20,00/)).toBeInTheDocument();
  });

  it('links to the canonical shop URL with cart=open', () => {
    renderPreview();

    const link = screen.getByRole('link');

    expect(link).toHaveAttribute('href', '/shop/bazar-del-sur-b7k2m9?cart=open');
    expect(link).toHaveClass('bg-transparent', 'hover:bg-highlight/10');
    expect(link).not.toHaveClass('rounded-2xl', 'border-2', 'bg-background');
  });

  it('opens the cart and navigates when the preview is clicked', () => {
    const openCart = vi.fn();
    renderPreview(buildCart(), vi.fn(), openCart);

    fireEvent.click(screen.getByRole('link'));

    expect(openCart).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('location')).toHaveTextContent(
      '/shop/bazar-del-sur-b7k2m9?cart=open',
    );
  });

  it('requests removal from the X button without navigating', () => {
    const cart = buildCart();
    const onRemoveRequest = vi.fn();
    const openCart = vi.fn();
    renderPreview(cart, onRemoveRequest, openCart);

    const removeButton = screen.getByRole('button', {
      name: 'Eliminar carrito de Bazar del Sur',
    });

    expect(removeButton).toHaveClass('size-11', 'z-10');
    expect(removeButton.previousElementSibling?.tagName).toBe('A');

    fireEvent.click(removeButton);

    expect(onRemoveRequest).toHaveBeenCalledWith(cart);
    expect(openCart).not.toHaveBeenCalled();
    expect(screen.getByTestId('location')).toHaveTextContent('/');
  });

  it('keeps mixed currencies separated inside the preview', () => {
    renderPreview(
      buildCart({
        items: [
          {
            productId: 'product-1',
            name: 'Zapatillas urbanas',
            unitPrice: 100,
            currency: 'ARS',
            quantity: 1,
            stock: 5,
          },
          {
            productId: 'product-2',
            name: 'Billetera',
            unitPrice: 10,
            currency: 'USD',
            quantity: 2,
            stock: 5,
          },
        ],
      }),
    );

    const labels = screen.getAllByText(/^Total en /).map((node) => node.textContent);

    expect(labels).toEqual(['Total en ARS', 'Total en USD']);
    expect(screen.getByText(/\$\s100,00/)).toBeInTheDocument();
    expect(screen.getByText(/US\$\s20,00/)).toBeInTheDocument();
  });
});
