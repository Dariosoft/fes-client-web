import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CART_STORAGE_KEY, CART_STORAGE_VERSION } from './shared/lib/cart/cart-constants';
import type { ShopCart } from './shared/lib/cart/cart-types';
import { appRoutes } from './routes';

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

const shop = {
  sellerAccountId: 'seller-1',
  slug: 'bazar-del-sur',
  publicId: 'b7k2m9',
  name: 'Bazar del Sur',
  description: null,
  headerBackground: '#f8f6f3',
  background: '#e9dbcd',
  primary: '#5b544e',
  highlight: '#bd7228',
  card: '#f5f5f5',
  logo: null,
};

const cartSeller1: ShopCart = {
  sellerAccountId: 'seller-1',
  shopSlug: 'bazar-del-sur-b7k2m9',
  shopName: 'Bazar del Sur',
  updatedAt: Date.now(),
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
};

const cartSeller2: ShopCart = {
  sellerAccountId: 'seller-2',
  shopSlug: 'tienda-dos-c2k3m4',
  shopName: 'Tienda Dos',
  updatedAt: Date.now(),
  items: [
    {
      productId: 'product-2',
      name: 'Billetera',
      unitPrice: 20,
      currency: 'USD',
      quantity: 1,
      stock: 5,
    },
  ],
};

const summary = {
  id: 'order-1',
  createdAt: '2026-12-31T14:00:00Z',
  shopName: 'Bazar del Sur',
  items: cartSeller1.items,
  totalsByCurrency: [{ currency: 'ARS', total: 2000 }],
  status: 'PLACED',
};

const detail = {
  ...summary,
  sellerAccountId: 'seller-1',
  deliveryAddress: {
    label: 'Casa',
    street: 'Av. Siempre Viva',
    number: '742',
    locality: 'Springfield',
    postalCode: '1234',
    province: 'Buenos Aires',
  },
  deliveryNotes: null,
  permissions: [],
  timeline: [
    { eventType: 'PLACED', occurredAt: '2026-12-31T14:00:00Z', actorRole: 'BUYER' },
  ],
  viewerRole: 'BUYER',
};

const address = {
  id: 'address-1',
  label: 'Casa',
  street: 'Av. Siempre Viva',
  number: '742',
  locality: 'Springfield',
  postalCode: '1234',
  province: 'Buenos Aires',
};

type Calls = { method: string; pathname: string; body: Record<string, unknown> }[];

function installFetch(): Calls {
  const calls: Calls = [];

  vi.spyOn(globalThis, 'fetch').mockImplementation((input, init) => {
    const url = toUrl(input);
    const method = init?.method ?? 'GET';
    const body =
      typeof init?.body === 'string'
        ? (JSON.parse(init.body) as Record<string, unknown>)
        : {};

    calls.push({ method, pathname: url.pathname, body });

    if (url.pathname === '/accounts/session') {
      return Promise.resolve(
        jsonResponse({
          authenticated: true,
          id: 'acc-1',
          email: 'ana@example.com',
          name: 'Ana',
        }),
      );
    }

    if (url.pathname === '/accounts/shops/bazar-del-sur-b7k2m9') {
      return Promise.resolve(jsonResponse(shop));
    }

    if (url.pathname === '/accounts/addresses') {
      return Promise.resolve(jsonResponse([address]));
    }

    if (url.pathname === '/accounts/logout') {
      return Promise.resolve(new Response(null, { status: 204 }));
    }

    if (url.pathname === '/catalog/publication') {
      return Promise.resolve(
        jsonResponse({ items: [], page: 1, size: 24, totalItems: 0, totalPages: 0 }),
      );
    }

    if (url.pathname === '/orders/purchases' && method === 'GET') {
      return Promise.resolve(jsonResponse([summary]));
    }

    if (url.pathname === '/orders/purchases' && method === 'POST') {
      return Promise.resolve(jsonResponse({ id: 'order-1' }, 201));
    }

    if (url.pathname === '/orders/purchases/order-1' && method === 'GET') {
      return Promise.resolve(jsonResponse(detail));
    }

    return Promise.resolve(jsonResponse({}, 404));
  });

  return calls;
}

function storedCarts(carts: ShopCart[]): Record<string, string> {
  return {
    [CART_STORAGE_KEY]: JSON.stringify({ version: CART_STORAGE_VERSION, carts }),
  };
}

function renderApp(initialEntry: string, initialStorage?: Record<string, string>) {
  if (initialStorage !== undefined) {
    for (const [key, value] of Object.entries(initialStorage)) {
      localStorage.setItem(key, value);
    }
  }

  const memoryRouter = createMemoryRouter(appRoutes, {
    initialEntries: [initialEntry],
  });

  return {
    memoryRouter,
    ...render(<RouterProvider router={memoryRouter} />),
  };
}

describe('orders end-to-end navigation', () => {
  beforeEach(() => {
    document.cookie = 'XSRF-TOKEN=flow-token; path=/';
    localStorage.clear();
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    localStorage.clear();
  });

  it('goes from shop cart to checkout, creates the order, opens its detail and removes only that shop cart', async () => {
    const calls = installFetch();
    const user = userEvent.setup();

    renderApp(
      '/shop/bazar-del-sur-b7k2m9?cart=open',
      storedCarts([cartSeller1, cartSeller2]),
    );

    const continueLink = await screen.findByRole('link', { name: 'Continuar la compra' });

    await user.click(continueLink);

    expect(await screen.findByRole('heading', { name: 'Finalizar compra' })).toBeInTheDocument();
    expect(screen.getByText('Resumen de tu compra')).toBeInTheDocument();

    await user.click(
      await screen.findByRole('radio', { name: /Casa: Av\. Siempre Viva 742/ }),
    );
    await user.click(screen.getByRole('button', { name: 'Enviar a WhatsApp' }));

    expect(
      await screen.findByRole('heading', { name: 'Pedido order-1' }),
    ).toBeInTheDocument();
    const purchaseCall = calls.find(
      (call) => call.pathname === '/orders/purchases' && call.method === 'POST',
    );

    expect(purchaseCall?.body).toMatchObject({
      tenantId: 'seller-1',
      items: [{ productId: 'product-1', quantity: 2 }],
    });

    await waitFor(() => {
      const stored = JSON.parse(localStorage.getItem(CART_STORAGE_KEY) ?? '{}') as {
        carts?: ShopCart[];
      };

      expect(stored.carts?.map((cart) => cart.sellerAccountId)).toEqual(['seller-2']);
    });
  });

  it('navigates from the account menu to purchases and from a purchase card to the order detail', async () => {
    installFetch();
    const user = userEvent.setup();

    renderApp('/');

    await user.click(await screen.findByRole('button', { name: 'Salir' }));
    const dialog = screen.getByRole('dialog', { name: 'Cuenta' });

    await user.click(within(dialog).getByRole('link', { name: 'Compras realizadas' }));

    expect(
      await screen.findByRole('heading', { name: 'Compras realizadas' }),
    ).toBeInTheDocument();
    const cardLink = await screen.findByRole('link', {
      name: 'Ver detalle del pedido order-1',
    });

    await act(async () => {
      await user.click(cardLink);
    });

    expect(
      await screen.findByRole('heading', { name: 'Pedido order-1' }),
    ).toBeInTheDocument();
  });
});
