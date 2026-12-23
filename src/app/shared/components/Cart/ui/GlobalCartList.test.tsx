import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { ShopCart } from '../../../lib/cart/cart-types';
import { renderWithCart } from '../../../../../test/render-with-cart';
import { GlobalCartList } from './GlobalCartList';

function buildCart(overrides: Partial<ShopCart> = {}): ShopCart {
  return {
    sellerAccountId: 'seller-1',
    shopSlug: 'bazar-del-sur-b7k2m9',
    shopName: 'Bazar del Sur',
    items: [
      {
        productId: 'product-1',
        name: 'Zapatillas urbanas',
        unitPrice: 1000,
        currency: 'ARS',
        quantity: 1,
        stock: 5,
      },
    ],
    updatedAt: Date.now(),
    ...overrides,
  };
}

function renderList(
  carts: ShopCart[],
  openCart = vi.fn(),
  onRemoveRequest = vi.fn(),
) {
  return renderWithCart(
    <GlobalCartList
      carts={carts}
      openCart={openCart}
      onRemoveRequest={onRemoveRequest}
    />,
  );
}

describe('GlobalCartList', () => {
  it('shows the empty state when there are no carts', () => {
    renderList([]);

    expect(screen.getByText('Tu carrito está vacío')).toBeInTheDocument();
    expect(
      screen.getByText('Agregá productos desde las tiendas para verlos acá'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });

  it('renders one preview per shop in the stored order', () => {
    renderList([
      buildCart(),
      buildCart({
        sellerAccountId: 'seller-2',
        shopSlug: 'otra-tienda-abc123',
        shopName: 'Otra tienda',
      }),
    ]);

    const list = screen.getByRole('list');
    const items = within(list).getAllByRole('listitem');

    expect(items).toHaveLength(2);
    expect(within(items[0]).getByText('Bazar del Sur')).toBeInTheDocument();
    expect(within(items[1]).getByText('Otra tienda')).toBeInTheDocument();
  });

  it('does not mix products between shops', () => {
    renderList([
      buildCart({
        items: [
          {
            productId: 'product-1',
            name: 'Zapatillas urbanas',
            unitPrice: 1000,
            currency: 'ARS',
            quantity: 2,
            stock: 5,
          },
        ],
      }),
      buildCart({
        sellerAccountId: 'seller-2',
        shopSlug: 'otra-tienda-abc123',
        shopName: 'Otra tienda',
        items: [
          {
            productId: 'product-9',
            name: 'Lámpara',
            unitPrice: 500,
            currency: 'ARS',
            quantity: 3,
            stock: 5,
          },
        ],
      }),
    ]);

    const items = screen.getAllByRole('listitem');

    expect(within(items[0]).getByText('2 unidades')).toBeInTheDocument();
    expect(within(items[1]).getByText('3 unidades')).toBeInTheDocument();
    expect(within(items[0]).getByText(/\$\s2\.000,00/)).toBeInTheDocument();
    expect(within(items[1]).getByText(/\$\s1\.500,00/)).toBeInTheDocument();
  });

  it('propagates open and removal requests with the selected cart', async () => {
    const openCart = vi.fn();
    const onRemoveRequest = vi.fn();
    const first = buildCart();
    const second = buildCart({
      sellerAccountId: 'seller-2',
      shopSlug: 'otra-tienda-abc123',
      shopName: 'Otra tienda',
    });
    const user = userEvent.setup();
    renderList([first, second], openCart, onRemoveRequest);

    const items = screen.getAllByRole('listitem');

    await user.click(within(items[1]).getByRole('link'));
    expect(openCart).toHaveBeenCalledTimes(1);

    await user.click(
      within(items[0]).getByRole('button', {
        name: 'Eliminar carrito de Bazar del Sur',
      }),
    );
    expect(onRemoveRequest).toHaveBeenCalledWith(first);
  });
});
