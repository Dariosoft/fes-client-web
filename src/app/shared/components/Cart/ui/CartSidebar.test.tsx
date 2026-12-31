import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useLocation } from 'react-router-dom';
import type { PublicShop } from '../../../api/account/types';
import { CART_STORAGE_KEY, CART_STORAGE_VERSION } from '../../../lib/cart/cart-constants';
import type { CartItem, ShopCart } from '../../../lib/cart/cart-types';
import { renderWithCart } from '../../../../../test/render-with-cart';
import { useCart } from '../hooks/use-cart/use-cart';
import { CartSidebar } from './CartSidebar';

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

const item: CartItem = {
  productId: 'product-1',
  name: 'Zapatillas urbanas',
  unitPrice: 1000,
  currency: 'ARS',
  quantity: 2,
  stock: 5,
};

function buildCart(overrides: Partial<ShopCart> = {}): ShopCart {
  return {
    sellerAccountId: 'seller-1',
    shopSlug: 'bazar-del-sur-b7k2m9',
    shopName: 'Bazar del Sur',
    items: [item],
    updatedAt: Date.now(),
    ...overrides,
  };
}

function storedCart(carts: ShopCart[]): Record<string, string> {
  return {
    [CART_STORAGE_KEY]: JSON.stringify({ version: CART_STORAGE_VERSION, carts }),
  };
}

function LocationProbe() {
  const location = useLocation();

  return <p data-testid="location">{`${location.pathname}${location.search}`}</p>;
}

function OpenProbe() {
  const { openCart, cartCount, unitCount } = useCart();

  return (
    <div>
      <button type="button" onClick={openCart}>
        open-cart
      </button>
      <p data-testid="counts">{`${String(cartCount)}|${String(unitCount)}`}</p>
    </div>
  );
}

function renderSidebar(
  carts: ShopCart[],
  initialEntry = '/',
  currentShop: PublicShop | null = null,
) {
  return renderWithCart(
    <>
      <CartSidebar />
      <OpenProbe />
      <LocationProbe />
    </>,
    {
      initialEntries: [initialEntry],
      currentShop,
      initialStorage: carts.length === 0 ? undefined : storedCart(carts),
    },
  );
}

function openSidebar() {
  fireEvent.click(screen.getByRole('button', { name: 'open-cart' }));
}

function sidebarPanel(container: HTMLElement): HTMLElement {
  const panel = container.querySelector('aside');

  if (panel === null) {
    throw new Error('Missing sidebar panel');
  }

  return panel;
}

describe('CartSidebar', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('renders global previews as a right sidebar', () => {
    const { container } = renderSidebar([buildCart()]);
    openSidebar();

    const dialog = screen.getByRole('dialog', { name: 'Mis Reservas' });
    const panel = sidebarPanel(container);

    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(panel).toHaveClass('sidebar-panel-right', 'sidebar-panel-open');
    expect(screen.getByRole('button', { name: 'Cerrar carrito' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Mis Reservas' })).toBeInTheDocument();
    expect(screen.getByText('Bazar del Sur')).toBeInTheDocument();
    expect(screen.getByRole('link')).toHaveAttribute(
      'href',
      '/shop/bazar-del-sur-b7k2m9?cart=open',
    );
  });

  it('shows the global empty state when there are no carts', () => {
    renderSidebar([]);
    openSidebar();

    expect(screen.getByRole('heading', { name: 'Mis Reservas' })).toBeInTheDocument();
    expect(screen.getByText('Tu carrito está vacío')).toBeInTheDocument();
  });

  it('renders the active shop cart items inside a shop', () => {
    const { container } = renderSidebar([buildCart()], '/shop/bazar-del-sur-b7k2m9', shop);
    openSidebar();

    expect(screen.getByRole('heading', { name: 'Reserva en Bazar del Sur' })).toBeInTheDocument();
    expect(screen.getByText('Zapatillas urbanas')).toBeInTheDocument();
    expect(
      within(
        screen.getByRole('group', { name: 'Cantidad de Zapatillas urbanas' }),
      ).getByText('2'),
    ).toBeInTheDocument();
    const continueButton = screen.getByRole('link', { name: 'Continuar la compra' });
    const scrollArea = sidebarPanel(container).querySelector('.overflow-y-auto');
    const totalLabel = screen.getByText('Total en ARS');
    const footer = continueButton.parentElement;

    expect(continueButton).toBeInTheDocument();
    expect(continueButton).toHaveAttribute('href', '/checkout/seller-1');
    expect(totalLabel).toBeInTheDocument();
    expect(footer?.contains(totalLabel)).toBe(true);
    expect(scrollArea?.contains(continueButton)).toBe(false);
    expect(scrollArea?.contains(totalLabel)).toBe(false);
  });

  it('shows the shop empty state when there is no cart for the shop', () => {
    renderSidebar([], '/shop/bazar-del-sur-b7k2m9', shop);
    openSidebar();

    expect(screen.getByRole('heading', { name: 'Reserva en Bazar del Sur' })).toBeInTheDocument();
    expect(screen.getByText('Tu carrito de esta tienda está vacío')).toBeInTheDocument();
  });

  it('confirms and cancels removing a global cart while suspending the sidebar', async () => {
    const { container } = renderSidebar([buildCart()]);
    const user = userEvent.setup();
    openSidebar();

    await user.click(screen.getByRole('button', { name: 'Eliminar carrito de Bazar del Sur' }));

    const modal = screen.getByRole('dialog', { name: '¿Eliminar el carrito?' });

    expect(modal).toHaveAccessibleDescription('Se eliminará el carrito de Bazar del Sur.');
    expect(sidebarPanel(container)).toHaveAttribute('inert');
    expect(sidebarPanel(container)).toHaveAttribute('aria-hidden', 'true');

    await user.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(screen.queryByRole('dialog', { name: '¿Eliminar el carrito?' })).not.toBeInTheDocument();
    expect(sidebarPanel(container)).not.toHaveAttribute('inert');
    expect(sidebarPanel(container)).not.toHaveAttribute('aria-hidden');
    expect(screen.getByText('Bazar del Sur')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Eliminar carrito de Bazar del Sur' }));
    fireEvent.keyDown(document, { key: 'Escape' });

    expect(screen.queryByRole('dialog', { name: '¿Eliminar el carrito?' })).not.toBeInTheDocument();
    expect(screen.getByText('Bazar del Sur')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Eliminar carrito de Bazar del Sur' }));
    await user.click(screen.getByRole('button', { name: 'Eliminar carrito' }));

    expect(screen.queryByRole('dialog', { name: '¿Eliminar el carrito?' })).not.toBeInTheDocument();
    expect(screen.getByText('Tu carrito está vacío')).toBeInTheDocument();
    expect(screen.getByTestId('counts')).toHaveTextContent('0|0');
    expect(screen.getByText('Carrito eliminado')).toBeInTheDocument();
  });

  it('confirms and cancels removing a shop item', async () => {
    const secondItem: CartItem = {
      ...item,
      productId: 'product-2',
      name: 'Billetera',
      unitPrice: 500,
      quantity: 1,
    };
    renderSidebar(
      [buildCart({ items: [item, secondItem] })],
      '/shop/bazar-del-sur-b7k2m9',
      shop,
    );
    const user = userEvent.setup();
    openSidebar();

    await user.click(
      screen.getByRole('button', { name: 'Quitar Zapatillas urbanas del carrito' }),
    );

    expect(screen.getByRole('dialog', { name: '¿Quitar producto?' })).toHaveAccessibleDescription(
      'Se quitará Zapatillas urbanas del carrito.',
    );

    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(screen.getByText('Zapatillas urbanas')).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: 'Quitar Zapatillas urbanas del carrito' }),
    );
    await user.click(screen.getByRole('button', { name: 'Quitar' }));

    expect(screen.queryByText('Zapatillas urbanas')).not.toBeInTheDocument();
    expect(screen.getByText('Billetera')).toBeInTheDocument();
    expect(screen.getByText('Producto eliminado del carrito')).toBeInTheDocument();
  });

  it('discards the shop cart after removing its last item', async () => {
    renderSidebar([buildCart()], '/shop/bazar-del-sur-b7k2m9', shop);
    const user = userEvent.setup();
    openSidebar();

    await user.click(
      screen.getByRole('button', { name: 'Quitar Zapatillas urbanas del carrito' }),
    );
    await user.click(screen.getByRole('button', { name: 'Quitar' }));

    expect(screen.getByText('Tu carrito de esta tienda está vacío')).toBeInTheDocument();
    expect(screen.getByTestId('counts')).toHaveTextContent('0|0');
  });

  it('closes the sidebar and removes cart=open from the URL', async () => {
    renderSidebar(
      [buildCart()],
      '/shop/bazar-del-sur-b7k2m9?cart=open&name=mesa',
      shop,
    );
    const user = userEvent.setup();

    expect(screen.getByRole('dialog', { name: 'Reserva en Bazar del Sur' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Cerrar carrito' }));

    expect(
      screen.queryByRole('dialog', { name: 'Reserva en Bazar del Sur' }),
    ).not.toBeInTheDocument();
    expect(screen.getByTestId('location')).toHaveTextContent(
      '/shop/bazar-del-sur-b7k2m9?name=mesa',
    );
  });
});
