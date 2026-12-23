import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useLocation } from 'react-router-dom';
import type { PublicShop } from '../../../api/account/types';
import type { Publication } from '../../../api/catalog/types';
import { CART_STORAGE_KEY, CART_STORAGE_VERSION } from '../../../lib/cart/cart-constants';
import type { ShopCart } from '../../../lib/cart/cart-types';
import { renderWithCart } from '../../../../../test/render-with-cart';
import { CART_COPY, QUICK_ADD_PILL_AUTO_CLOSE_MS } from '../constants';
import { useCart } from '../hooks/use-cart/use-cart';
import { QuickAddButton } from './QuickAddButton';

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

const product: Publication = {
  id: 'product-1',
  slug: 'product-1-slug',
  publicId: 'pub-product-1',
  name: 'Zapatillas urbanas',
  price: 45999.5,
  currency: 'ARS',
  stock: 3,
  category: null,
  images: [],
};

function CartProbe() {
  const { carts } = useCart();

  return <p data-testid="carts">{JSON.stringify(carts)}</p>;
}

function LocationProbe() {
  const location = useLocation();

  return <p data-testid="location">{`${location.pathname}${location.search}`}</p>;
}

function renderQuickAdd({
  currentProduct = product,
  shopProp = shop,
  onParentClick = vi.fn(),
  initialStorage,
}: {
  currentProduct?: Publication;
  shopProp?: PublicShop | null;
  onParentClick?: () => void;
  initialStorage?: Record<string, string>;
} = {}) {
  return renderWithCart(
    <>
      <div onClick={onParentClick}>
        <QuickAddButton product={currentProduct} shop={shopProp} />
      </div>
      <CartProbe />
      <LocationProbe />
    </>,
    { initialStorage },
  );
}

function storedCart(quantity: number): Record<string, string> {
  const cart: ShopCart = {
    sellerAccountId: 'seller-1',
    shopSlug: 'bazar-del-sur-b7k2m9',
    shopName: 'Bazar del Sur',
    items: [
      {
        productId: 'product-1',
        name: 'Zapatillas urbanas',
        unitPrice: 45999.5,
        currency: 'ARS',
        quantity,
        stock: 3,
      },
    ],
    updatedAt: Date.now(),
  };

  return {
    [CART_STORAGE_KEY]: JSON.stringify({ version: CART_STORAGE_VERSION, carts: [cart] }),
  };
}

describe('QuickAddButton', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('adds one unit with an accessible label and no network in a shop', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch');
    renderQuickAdd();

    const button = screen.getByRole('button', {
      name: 'Agregar Zapatillas urbanas al carrito',
    });

    expect(button).toHaveClass(
      'size-9',
      'rounded-full',
      'border',
      'bg-foreground/80',
      'text-background',
    );
    expect(button.parentElement).toHaveClass('absolute', 'right-1', 'bottom-1');

    fireEvent.click(button);

    await waitFor(() => {
      const carts = JSON.parse(screen.getByTestId('carts').textContent ?? '[]') as Array<{
        sellerAccountId: string;
        items: Array<{ productId: string; quantity: number }>;
      }>;

      expect(carts).toHaveLength(1);
      expect(carts[0]?.sellerAccountId).toBe('seller-1');
      expect(carts[0]?.items[0]).toEqual(
        expect.objectContaining({ productId: 'product-1', quantity: 1 }),
      );
    });

    const pill = await screen.findByRole('group', {
      name: 'Cantidad de Zapatillas urbanas',
    });

    expect(pill).toHaveClass('quick-add-pill-in');
    expect(within(pill).getByText('1')).toHaveClass('quick-add-pop');
    expect(
      within(pill).getByRole('button', { name: 'Quitar Zapatillas urbanas del carrito' }),
    ).toBeInTheDocument();
    expect(
      within(pill).getByRole('button', { name: 'Aumentar cantidad de Zapatillas urbanas' }),
    ).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.getByText(CART_COPY.addSuccess)).toBeInTheDocument();
  });

  it('prevents click propagation and navigation', async () => {
    const onParentClick = vi.fn();
    renderQuickAdd({ onParentClick });

    fireEvent.click(screen.getByRole('button', { name: /Agregar Zapatillas urbanas/ }));

    await waitFor(() => expect(onParentClick).not.toHaveBeenCalled());
    expect(onParentClick).not.toHaveBeenCalled();
    expect(screen.getByTestId('location')).toHaveTextContent('/');
  });

  it('is disabled when the product has zero stock', () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch');
    renderQuickAdd({ currentProduct: { ...product, stock: 0 } });

    const button = screen.getByRole('button', {
      name: 'Agregar Zapatillas urbanas al carrito',
    });

    expect(button).toBeDisabled();
    fireEvent.click(button);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.getByTestId('carts')).toHaveTextContent('[]');
  });

  it('shows an accessible error and keeps the cart intact when resolution fails', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('network down'));
    renderQuickAdd({ shopProp: null });

    fireEvent.click(
      screen.getByRole('button', { name: 'Agregar Zapatillas urbanas al carrito' }),
    );

    expect(await screen.findByRole('alert')).toHaveTextContent(CART_COPY.addError);
    expect(screen.getByTestId('carts')).toHaveTextContent('[]');
    expect(screen.getByTestId('location')).toHaveTextContent('/');
  });

  it('blocks repeated clicks while pending', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(() => new Promise(() => undefined));
    renderQuickAdd({ shopProp: null });

    const button = screen.getByRole('button', {
      name: 'Agregar Zapatillas urbanas al carrito',
    });

    fireEvent.click(button);

    await waitFor(() => {
      expect(button).toBeDisabled();
      expect(button).toHaveAttribute('aria-busy', 'true');
    });
  });

  it('increments and decrements one unit from the pill and replaces trash with minus above one', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch');
    renderQuickAdd();

    fireEvent.click(
      screen.getByRole('button', { name: 'Agregar Zapatillas urbanas al carrito' }),
    );
    await screen.findByRole('group', { name: 'Cantidad de Zapatillas urbanas' });

    fireEvent.click(
      screen.getByRole('button', { name: 'Aumentar cantidad de Zapatillas urbanas' }),
    );

    await waitFor(() => {
      const pill = screen.getByRole('group', { name: 'Cantidad de Zapatillas urbanas' });
      expect(within(pill).getByText('2')).toBeInTheDocument();
    });
    expect(
      screen.getByRole('button', { name: 'Reducir cantidad de Zapatillas urbanas' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Quitar Zapatillas urbanas del carrito' }),
    ).not.toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: 'Reducir cantidad de Zapatillas urbanas' }),
    );

    await waitFor(() => {
      const pill = screen.getByRole('group', { name: 'Cantidad de Zapatillas urbanas' });
      expect(pill).toHaveClass('quick-add-pill-in');
    expect(within(pill).getByText('1')).toHaveClass('quick-add-pop');
    });
    expect(
      screen.getByRole('button', { name: 'Quitar Zapatillas urbanas del carrito' }),
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: 'Quitar Zapatillas urbanas del carrito' }),
    );

    await waitFor(() => expect(screen.getByTestId('carts')).toHaveTextContent('[]'));
    expect(
      screen.getByRole('button', { name: 'Agregar Zapatillas urbanas al carrito' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'Cantidad de Zapatillas urbanas' })).not.toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('closes the pill on outside click, blur or Escape and shows the selected quantity on the trigger', async () => {
    renderQuickAdd();

    fireEvent.click(
      screen.getByRole('button', { name: 'Agregar Zapatillas urbanas al carrito' }),
    );
    await screen.findByRole('group', { name: 'Cantidad de Zapatillas urbanas' });
    fireEvent.click(
      screen.getByRole('button', { name: 'Aumentar cantidad de Zapatillas urbanas' }),
    );

    await waitFor(() => {
      const pill = screen.getByRole('group', { name: 'Cantidad de Zapatillas urbanas' });
      expect(within(pill).getByText('2')).toBeInTheDocument();
    });

    fireEvent.pointerDown(document.body);

    await waitFor(() =>
      expect(
        screen.queryByRole('group', { name: 'Cantidad de Zapatillas urbanas' }),
      ).not.toBeInTheDocument(),
    );

    const quantityButton = screen.getByRole('button', {
      name: 'Editar cantidad de Zapatillas urbanas en el carrito, 2 unidades',
    });

    expect(quantityButton).toHaveTextContent('2');
    expect(quantityButton).toHaveClass('size-9', 'rounded-full');

    fireEvent.click(quantityButton);
    const reopenedPill = await screen.findByRole('group', {
      name: 'Cantidad de Zapatillas urbanas',
    });

    fireEvent.blur(
      within(reopenedPill).getByRole('button', {
        name: 'Aumentar cantidad de Zapatillas urbanas',
      }),
      { relatedTarget: null },
    );

    await waitFor(() =>
      expect(
        screen.queryByRole('group', { name: 'Cantidad de Zapatillas urbanas' }),
      ).not.toBeInTheDocument(),
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Editar cantidad de Zapatillas urbanas en el carrito, 2 unidades',
      }),
    );
    await screen.findByRole('group', { name: 'Cantidad de Zapatillas urbanas' });

    fireEvent.keyDown(document, { key: 'Escape' });

    await waitFor(() =>
      expect(
        screen.queryByRole('group', { name: 'Cantidad de Zapatillas urbanas' }),
      ).not.toBeInTheDocument(),
    );
  });

  it('auto-closes the pill after a brief inactivity period and shows the reserved total', () => {
    vi.useFakeTimers();
    renderQuickAdd({ initialStorage: storedCart(1) });

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Editar cantidad de Zapatillas urbanas en el carrito, 1 unidad',
      }),
    );
    expect(
      screen.getByRole('group', { name: 'Cantidad de Zapatillas urbanas' }),
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: 'Aumentar cantidad de Zapatillas urbanas' }),
    );
    expect(
      within(screen.getByRole('group', { name: 'Cantidad de Zapatillas urbanas' })).getByText('2'),
    ).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(QUICK_ADD_PILL_AUTO_CLOSE_MS - 1);
    });
    expect(
      screen.getByRole('group', { name: 'Cantidad de Zapatillas urbanas' }),
    ).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(1);
    });

    expect(
      screen.queryByRole('group', { name: 'Cantidad de Zapatillas urbanas' }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', {
        name: 'Editar cantidad de Zapatillas urbanas en el carrito, 2 unidades',
      }),
    ).toHaveTextContent('2');
  });

  it('disables the pill increase when the stock limit is reached', async () => {
    renderQuickAdd({ currentProduct: { ...product, stock: 2 } });

    fireEvent.click(
      screen.getByRole('button', { name: 'Agregar Zapatillas urbanas al carrito' }),
    );
    await screen.findByRole('group', { name: 'Cantidad de Zapatillas urbanas' });

    fireEvent.click(
      screen.getByRole('button', { name: 'Aumentar cantidad de Zapatillas urbanas' }),
    );

    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Aumentar cantidad de Zapatillas urbanas' }),
      ).toBeDisabled(),
    );
  });
});
