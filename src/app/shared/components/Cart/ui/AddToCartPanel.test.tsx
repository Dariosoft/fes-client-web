import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useLocation } from 'react-router-dom';
import type { PublicShop } from '../../../api/account/types';
import type { PublicationDetail } from '../../../api/catalog/types';
import { renderWithCart } from '../../../../../test/render-with-cart';
import { CART_COPY } from '../constants';
import { useCart } from '../hooks/use-cart/use-cart';
import { AddToCartPanel } from './AddToCartPanel';

const shop: PublicShop = {
  sellerAccountId: 'seller-1',
  slug: 'bazar-del-sur',
  publicId: 'b7k2m9',
  name: 'Bazar del Sur',
  description: null,
  headerBackground: '#f8f6f3',
  background: '#3f3a35',
  primary: '#5b544e',
  highlight: '#bd7228',
  card: '#d9d3cd',
  logo: null,
};

const publication: PublicationDetail = {
  id: 'product-1',
  slug: 'product-1-slug',
  publicId: 'pub-product-1',
  name: 'Zapatillas urbanas',
  price: 45999.5,
  currency: 'ARS',
  stock: 3,
  description: 'Suela de goma.',
  sellerAccountId: 'seller-1',
  category: null,
  images: [],
};

function jsonResponse(body: unknown): Response {
  return new Response(JSON.stringify(body), {
    headers: { 'Content-Type': 'application/json' },
  });
}

function CartProbe() {
  const { carts } = useCart();

  return <p data-testid="carts">{JSON.stringify(carts)}</p>;
}

function LocationProbe() {
  const location = useLocation();

  return <p data-testid="location">{`${location.pathname}${location.search}`}</p>;
}

function renderPanel(
  currentPublication: PublicationDetail = publication,
  currentShop: PublicShop | null = shop,
  returnHref?: string,
) {
  return renderWithCart(
    <>
      <AddToCartPanel
        publication={currentPublication}
        shop={currentShop}
        returnHref={returnHref}
      />
      <CartProbe />
      <LocationProbe />
    </>,
  );
}

function cartItems() {
  const carts = JSON.parse(screen.getByTestId('carts').textContent ?? '[]') as Array<{
    sellerAccountId: string;
    items: Array<{ productId: string; quantity: number }>;
  }>;

  return carts[0]?.items ?? [];
}

describe('AddToCartPanel', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('adds the selected quantity using the provided shop without network', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch');
    renderPanel();

    const input = screen.getByLabelText('Cantidad');

    expect(input).toHaveAttribute('type', 'number');
    expect(input).toHaveAttribute('inputmode', 'numeric');
    expect(input).toHaveAttribute('min', '1');
    expect(input).toHaveAttribute('max', '3');
    expect(input).toHaveValue(1);
    expect(input).toHaveClass('w-20', 'shrink-0');
    const addButton = screen.getByRole('button', { name: 'Agregar al carrito' });
    expect(addButton).toHaveClass('min-w-0', 'flex-1');
    expect(addButton.parentElement).toBe(input.parentElement);

    fireEvent.change(input, { target: { value: '2' } });
    expect(input).toHaveValue(2);

    fireEvent.click(screen.getByRole('button', { name: 'Agregar al carrito' }));

    await waitFor(() => expect(cartItems()).toEqual([
      expect.objectContaining({ productId: 'product-1', quantity: 2 }),
    ]));
    expect(fetchMock).not.toHaveBeenCalled();
    expect(await screen.findByText(CART_COPY.addSuccess)).toBeInTheDocument();
    expect(screen.getByTestId('location')).toHaveTextContent('/');
  });

  it('navigates back to the provided route after adding to the cart', async () => {
    renderPanel(publication, shop, '/shop/bazar-del-sur-b7k2m9?name=mesa&page=2&size=48');

    fireEvent.click(screen.getByRole('button', { name: 'Agregar al carrito' }));

    await waitFor(() =>
      expect(screen.getByTestId('location')).toHaveTextContent(
        '/shop/bazar-del-sur-b7k2m9?name=mesa&page=2&size=48',
      ),
    );
    expect(cartItems()).toEqual([
      expect.objectContaining({ productId: 'product-1', quantity: 1 }),
    ]);
  });

  it('disables quantity and submit with zero stock', () => {
    renderPanel({ ...publication, stock: 0 });

    expect(screen.getByLabelText('Cantidad')).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Agregar al carrito' })).toBeDisabled();
    expect(screen.getByText(CART_COPY.outOfStockMessage)).toBeInTheDocument();
  });

  it('allows unlimited quantity when stock is null', async () => {
    renderPanel({ ...publication, stock: null });

    const input = screen.getByLabelText('Cantidad');

    expect(input).not.toHaveAttribute('max');

    fireEvent.change(input, { target: { value: '10' } });
    expect(input).toHaveValue(10);

    fireEvent.click(screen.getByRole('button', { name: 'Agregar al carrito' }));

    await waitFor(() =>
      expect(cartItems()).toEqual([
        expect.objectContaining({ productId: 'product-1', quantity: 10 }),
      ]),
    );
  });

  it('normalizes the quantity to the available stock', async () => {
    renderPanel();

    const input = screen.getByLabelText('Cantidad');

    fireEvent.change(input, { target: { value: '10' } });
    fireEvent.change(input, { target: { value: '0' } });
    expect(input).toHaveValue(1);

    fireEvent.change(input, { target: { value: '10' } });
    expect(input).toHaveValue(3);

    fireEvent.click(screen.getByRole('button', { name: 'Agregar al carrito' }));

    await waitFor(() =>
      expect(cartItems()).toEqual([
        expect.objectContaining({ productId: 'product-1', quantity: 3 }),
      ]),
    );
  });

  it('resolves the shop through the API when it is not provided', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(jsonResponse(shop));
    renderPanel(publication, null);

    fireEvent.click(screen.getByRole('button', { name: 'Agregar al carrito' }));

    await waitFor(() => expect(cartItems()).toHaveLength(1));
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/accounts/shops/by-account/seller-1'),
      expect.objectContaining({ credentials: 'omit' }),
    );
    expect(screen.getByTestId('location')).toHaveTextContent('/');
  });

  it('shows an accessible error without mutating the cart when resolution fails', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('network down'));
    renderPanel(publication, null);

    fireEvent.click(screen.getByRole('button', { name: 'Agregar al carrito' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(CART_COPY.addError);
    expect(screen.getByTestId('carts')).toHaveTextContent('[]');
    expect(screen.getByTestId('location')).toHaveTextContent('/');
  });
});
