import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes, useLocation, useNavigationType } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PublicShop } from '../../shared/api/account/types';
import type { Publication, PublicationDetail } from '../../shared/api/catalog/types';
import { CART_STORAGE_KEY, CART_STORAGE_VERSION, CART_TTL_MS } from '../../shared/lib/cart/cart-constants';
import type { CartItem, ShopCart } from '../../shared/lib/cart/cart-types';
import { renderWithCart } from '../../../test/render-with-cart';
import { PublicationDetail as PublicationDetailView } from '../PublicationDetail/PublicationDetail';
import { SellerShop } from '../SellerShop/SellerShop';
import { ShopPublicationDetail } from '../ShopPublicationDetail/ShopPublicationDetail';
import { ShopScope } from '../ShopScope/ShopScope';
import { Storefront } from '../Storefront/Storefront';
import { Layout } from './Layout';

const T0 = 1_766_400_000_000;

const shop1: PublicShop = {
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

const shop2: PublicShop = {
  sellerAccountId: 'seller-2',
  slug: 'tienda-dos',
  publicId: 'c2k3m4',
  name: 'Tienda Dos',
  description: null,
  headerBackground: '#f4f7f8',
  background: '#224455',
  primary: '#224455',
  highlight: '#336688',
  card: '#ccddee',
  logo: null,
};

const product1Summary: Publication = {
  id: 'product-1',
  slug: 'product-1-slug',
  publicId: 'pub-product-1',
  name: 'Mesa ratona',
  price: 1000,
  currency: 'ARS',
  stock: 3,
  category: null,
  images: [],
};

const product1Detail: PublicationDetail = {
  ...product1Summary,
  description: null,
  sellerAccountId: 'seller-1',
};

const product2Summary: Publication = {
  id: 'product-2',
  slug: 'product-2-slug',
  publicId: 'pub-product-2',
  name: 'Lámpara',
  price: 2000,
  currency: 'USD',
  stock: 5,
  category: null,
  images: [],
};

const product2Detail: PublicationDetail = {
  ...product2Summary,
  description: null,
  sellerAccountId: 'seller-2',
};

const mesaItem: CartItem = {
  productId: 'product-1',
  name: 'Mesa ratona',
  unitPrice: 1000,
  currency: 'ARS',
  quantity: 2,
  stock: 3,
};

const lampItem: CartItem = {
  productId: 'product-2',
  name: 'Lámpara',
  unitPrice: 2000,
  currency: 'USD',
  quantity: 1,
  stock: 5,
};

function buildCart(overrides: Partial<ShopCart> = {}): ShopCart {
  return {
    sellerAccountId: 'seller-1',
    shopSlug: 'bazar-del-sur-b7k2m9',
    shopName: 'Bazar del Sur',
    items: [mesaItem],
    updatedAt: Date.now(),
    ...overrides,
  };
}

function storageFor(carts: ShopCart[]): Record<string, string> {
  return {
    [CART_STORAGE_KEY]: JSON.stringify({ version: CART_STORAGE_VERSION, carts }),
  };
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function toUrl(input: Parameters<typeof fetch>[0]): URL {
  if (input instanceof URL) {
    return input;
  }

  return new URL(typeof input === 'string' ? input : input.url);
}

let requestedUrls: URL[] = [];

function installApiMock(): URL[] {
  const urls: URL[] = [];

  vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
    const url = toUrl(input);
    urls.push(url);

    if (url.pathname === '/accounts/session') {
      return Promise.resolve(jsonResponse({ authenticated: false }));
    }

    if (url.pathname === '/catalog/publication') {
      const sellerAccountId = url.searchParams.get('sellerAccountId');
      const items =
        sellerAccountId === 'seller-1'
          ? [product1Summary]
          : sellerAccountId === 'seller-2'
            ? [product2Summary]
            : [product1Summary, product2Summary];

      return Promise.resolve(
        jsonResponse({
          items,
          page: 1,
          size: 24,
          totalItems: items.length,
          totalPages: 1,
        }),
      );
    }

    if (url.pathname.startsWith('/catalog/publication/')) {
      const ref = decodeURIComponent(url.pathname.split('/').at(-1) ?? '');

      if (ref === 'product-1-slug-pub-product-1') {
        return Promise.resolve(jsonResponse(product1Detail));
      }

      if (ref === 'product-2-slug-pub-product-2') {
        return Promise.resolve(jsonResponse(product2Detail));
      }

      return Promise.resolve(jsonResponse({}, 404));
    }

    if (url.pathname.startsWith('/accounts/shops/by-account/')) {
      const sellerAccountId = decodeURIComponent(url.pathname.split('/').at(-1) ?? '');

      if (sellerAccountId === 'seller-1') {
        return Promise.resolve(jsonResponse(shop1));
      }

      if (sellerAccountId === 'seller-2') {
        return Promise.resolve(jsonResponse(shop2));
      }

      return Promise.resolve(jsonResponse({}, 404));
    }

    if (url.pathname.startsWith('/accounts/shops/')) {
      const slug = decodeURIComponent(url.pathname.split('/').at(-1) ?? '');

      if (slug === 'bazar-del-sur-b7k2m9') {
        return Promise.resolve(jsonResponse(shop1));
      }

      if (slug === 'tienda-dos-c2k3m4') {
        return Promise.resolve(jsonResponse(shop2));
      }

      return Promise.resolve(jsonResponse({}, 404));
    }

    return Promise.resolve(jsonResponse({}, 404));
  });

  return urls;
}

function LocationProbe() {
  const location = useLocation();
  const navigationType = useNavigationType();

  return (
    <p data-testid="location">{`${location.pathname}${location.search}|${navigationType}`}</p>
  );
}

function renderApp(initialEntry: string, initialStorage?: Record<string, string>) {
  return renderWithCart(
    <>
      <LocationProbe />
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Storefront />} />
          <Route path="publication/:productRef" element={<PublicationDetailView />} />
          <Route path="shop/:shopSlug" element={<ShopScope />}>
            <Route index element={<SellerShop />} />
            <Route path="publication/:productRef" element={<ShopPublicationDetail />} />
          </Route>
        </Route>
      </Routes>
    </>,
    { initialEntries: [initialEntry], initialStorage, withCartProvider: false },
  );
}

describe('Shopping cart integration', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    requestedUrls = installApiMock();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    localStorage.clear();
  });

  it('adds from a global card, updates the badge and persists after remount', async () => {
    const user = userEvent.setup();
    const first = renderApp('/');

    await screen.findByRole('heading', { name: 'Mesa ratona' });
    expect(
      screen.getByRole('button', { name: 'Abrir carrito, 0 carritos' }),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: 'Agregar Mesa ratona al carrito' }),
    );

    expect(
      await screen.findByRole('button', { name: 'Abrir carrito, 1 carrito' }),
    ).toBeInTheDocument();
    expect(
      requestedUrls.some(
        (url) => url.pathname === '/catalog/publication/product-1-slug-pub-product-1',
      ),
    ).toBe(true);
    expect(
      requestedUrls.some((url) => url.pathname === '/accounts/shops/by-account/seller-1'),
    ).toBe(true);
    expect(screen.getByTestId('location').textContent).toMatch(/^\/\|/);

    first.unmount();
    renderApp('/');

    expect(
      await screen.findByRole('button', { name: 'Abrir carrito, 1 carrito' }),
    ).toBeInTheDocument();
  });

  it('adds from a shop card without seller network and sums units in the shop badge', async () => {
    const user = userEvent.setup();
    renderApp('/shop/bazar-del-sur-b7k2m9');

    await screen.findByRole('heading', { name: 'Mesa ratona' });
    expect(
      screen.getByRole('button', { name: 'Abrir carrito, 0 unidades en esta tienda' }),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: 'Agregar Mesa ratona al carrito' }),
    );
    expect(
      await screen.findByRole('button', { name: 'Abrir carrito, 1 unidad en esta tienda' }),
    ).toBeInTheDocument();

    await user.click(
      await screen.findByRole('button', { name: 'Aumentar cantidad de Mesa ratona' }),
    );
    expect(
      await screen.findByRole('button', { name: 'Abrir carrito, 2 unidades en esta tienda' }),
    ).toBeInTheDocument();
    expect(requestedUrls.some((url) => url.pathname.startsWith('/catalog/publication/'))).toBe(
      false,
    );
    expect(
      requestedUrls.some((url) => url.pathname.startsWith('/accounts/shops/by-account/')),
    ).toBe(false);
  });

  it('adds from a global detail with the selected quantity', async () => {
    const user = userEvent.setup();
    renderApp('/publication/product-1-slug-pub-product-1');

    await screen.findByRole('heading', { level: 1, name: 'Mesa ratona' });
    await screen.findByRole('link', { name: 'Ver tienda Bazar del Sur' });
    fireEvent.change(screen.getByLabelText('Cantidad'), { target: { value: '2' } });
    await user.click(screen.getByRole('button', { name: 'Agregar al carrito' }));

    expect(
      await screen.findByRole('button', { name: 'Abrir carrito, 1 carrito' }),
    ).toBeInTheDocument();
    expect(
      requestedUrls.some((url) => url.pathname === '/accounts/shops/by-account/seller-1'),
    ).toBe(true);
    await waitFor(() =>
      expect(screen.getByTestId('location').textContent).toMatch(/^\/\|/),
    );
  });

  it('adds from a shop detail without resolving the seller again', async () => {
    const user = userEvent.setup();
    renderApp('/shop/bazar-del-sur-b7k2m9/publication/product-1-slug-pub-product-1');

    await screen.findByRole('heading', { level: 1, name: 'Mesa ratona' });
    fireEvent.change(screen.getByLabelText('Cantidad'), { target: { value: '2' } });
    await user.click(screen.getByRole('button', { name: 'Agregar al carrito' }));

    expect(
      await screen.findByRole('button', { name: 'Abrir carrito, 2 unidades en esta tienda' }),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByTestId('location').textContent).toMatch(
        /^\/shop\/bazar-del-sur-b7k2m9\|/,
      ),
    );
    expect(
      requestedUrls.some((url) => url.pathname.startsWith('/accounts/shops/by-account/')),
    ).toBe(false);
  });

  it('navigates from a global preview to the shop with cart=open and opens the sidebar', async () => {
    const user = userEvent.setup();
    renderApp('/', storageFor([buildCart()]));

    await user.click(
      await screen.findByRole('button', { name: 'Abrir carrito, 1 carrito' }),
    );

    expect(await screen.findByRole('dialog', { name: 'Mis Reservas' })).toBeInTheDocument();
    const preview = screen.getByRole('link', { name: /Bazar del Sur/ });

    expect(preview).toHaveAttribute('href', '/shop/bazar-del-sur-b7k2m9?cart=open');

    await user.click(preview);

    await waitFor(() =>
      expect(screen.getByTestId('location').textContent).toMatch(
        /^\/shop\/bazar-del-sur-b7k2m9\?cart=open\|/,
      ),
    );
    const dialog = await screen.findByRole('dialog', {
      name: 'Reserva en Bazar del Sur',
    });

    expect(await within(dialog).findByText('Mesa ratona')).toBeInTheDocument();
    expect(
      within(
        within(dialog).getByRole('group', { name: 'Cantidad de Mesa ratona' }),
      ).getByText('2'),
    ).toBeInTheDocument();
  });

  it('closes the sidebar removing only the cart parameter with replace', async () => {
    const user = userEvent.setup();
    renderApp('/shop/bazar-del-sur-b7k2m9?ref=promo&cart=open', storageFor([buildCart()]));

    expect(
      await screen.findByRole('dialog', { name: 'Reserva en Bazar del Sur' }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Cerrar carrito' }));

    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Reserva en Bazar del Sur' }),
      ).not.toBeInTheDocument(),
    );
    expect(screen.getByTestId('location').textContent).toBe(
      '/shop/bazar-del-sur-b7k2m9?ref=promo|REPLACE',
    );
  });

  it('keeps two shops separate and suspends the sidebar while confirming removal', async () => {
    const user = userEvent.setup();
    renderApp(
      '/',
      storageFor([
        buildCart(),
        buildCart({
          sellerAccountId: 'seller-2',
          shopSlug: 'tienda-dos-c2k3m4',
          shopName: 'Tienda Dos',
          items: [lampItem],
        }),
      ]),
    );

    await user.click(
      await screen.findByRole('button', { name: 'Abrir carrito, 2 carritos' }),
    );
    const sidebar = screen.getByRole('dialog', { name: 'Mis Reservas' });
    const listItems = within(sidebar).getAllByRole('listitem');

    expect(listItems).toHaveLength(2);
    expect(within(listItems[0]).getByText('Bazar del Sur')).toBeInTheDocument();
    expect(within(listItems[0]).getByText('2 unidades')).toBeInTheDocument();
    expect(within(listItems[0]).getByText(/\$\s2\.000,00/)).toBeInTheDocument();
    expect(within(listItems[1]).getByText('Tienda Dos')).toBeInTheDocument();
    expect(within(listItems[1]).getByText('1 unidad')).toBeInTheDocument();
    expect(within(listItems[1]).getByText(/US\$\s2\.000,00/)).toBeInTheDocument();

    await user.click(
      within(listItems[0]).getByRole('button', { name: 'Eliminar carrito de Bazar del Sur' }),
    );
    expect(await screen.findByRole('dialog', { name: '¿Eliminar el carrito?' })).toBeInTheDocument();
    expect(sidebar).toHaveAttribute('inert');
    expect(sidebar).toHaveAttribute('aria-hidden', 'true');

    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: '¿Eliminar el carrito?' }),
      ).not.toBeInTheDocument(),
    );
    expect(sidebar).not.toHaveAttribute('inert');
    expect(within(sidebar).getAllByRole('listitem')).toHaveLength(2);

    await user.click(
      within(sidebar).getByRole('button', { name: 'Eliminar carrito de Bazar del Sur' }),
    );
    await user.click(screen.getByRole('button', { name: 'Eliminar carrito' }));

    await waitFor(() => expect(within(sidebar).getAllByRole('listitem')).toHaveLength(1));
    expect(within(sidebar).getByText('Tienda Dos')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Abrir carrito, 1 carrito' }),
    ).toBeInTheDocument();
  });

  it('removes expired carts from the badge and sidebar after two hours', () => {
    vi.useFakeTimers();
    vi.setSystemTime(T0);
    renderApp('/', storageFor([buildCart()]));

    fireEvent.click(screen.getByRole('button', { name: 'Abrir carrito, 1 carrito' }));
    const sidebar = screen.getByRole('dialog', { name: 'Mis Reservas' });

    expect(within(sidebar).getByText('Bazar del Sur')).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(CART_TTL_MS);
    });

    expect(
      screen.getByRole('button', { name: 'Abrir carrito, 0 carritos' }),
    ).toBeInTheDocument();
    expect(within(sidebar).getByText('Tu carrito está vacío')).toBeInTheDocument();
  });

  it('navigates to the shop checkout from Continuar la compra without creating an order', async () => {
    const user = userEvent.setup();
    renderApp('/shop/bazar-del-sur-b7k2m9?cart=open', storageFor([buildCart()]));

    await screen.findByRole('heading', { name: 'Mesa ratona' });
    const dialog = screen.getByRole('dialog', { name: 'Reserva en Bazar del Sur' });
    const requestCountBefore = requestedUrls.length;

    const continueLink = within(dialog).getByRole('link', { name: 'Continuar la compra' });

    expect(continueLink).toHaveAttribute('href', '/checkout/seller-1');

    await user.click(continueLink);

    expect(screen.getByTestId('location')).toHaveTextContent('/checkout/seller-1');
    expect(requestedUrls.length).toBe(requestCountBefore);
    expect(requestedUrls.some((url) => url.pathname.startsWith('/orders'))).toBe(false);
  });
});
