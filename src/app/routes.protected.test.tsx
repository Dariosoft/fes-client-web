import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { redirectToUrl } from './shared/lib/auth-return-url/auth-return-url';
import { appRoutes } from './routes';

vi.mock('./shared/lib/auth-return-url/auth-return-url', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('./shared/lib/auth-return-url/auth-return-url')>();

  return { ...actual, redirectToUrl: vi.fn() };
});

const redirectToUrlMock = vi.mocked(redirectToUrl);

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

const detailFixture = {
  id: 'order-1',
  createdAt: '2026-12-31T14:00:00Z',
  shopName: 'Bazar del Sur',
  sellerAccountId: 'seller-1',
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
  totalsByCurrency: [{ currency: 'ARS', total: 1000 }],
  status: 'PLACED',
  deliveryAddress: {
    street: 'Calle 1',
    number: '10',
    locality: 'Centro',
    postalCode: '5000',
    province: 'Córdoba',
  },
  deliveryNotes: null,
  permissions: [],
  timeline: [
    { eventType: 'PLACED', occurredAt: '2026-12-31T14:00:00Z', actorRole: 'BUYER' },
  ],
  viewerRole: 'BUYER',
};

function installFetch(isAuthenticated: () => boolean = () => false) {
  vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
    const url = toUrl(input);

    if (url.pathname === '/accounts/session') {
      return Promise.resolve(
        jsonResponse(
          isAuthenticated()
            ? { authenticated: true, id: 'acc-1', email: 'ana@example.com', name: 'Ana' }
            : { authenticated: false },
        ),
      );
    }

    if (url.pathname === '/accounts/addresses') {
      return Promise.resolve(jsonResponse([]));
    }

    if (url.pathname === '/orders/purchases' || url.pathname === '/orders/purchases/order-1') {
      return Promise.resolve(
        jsonResponse(url.pathname === '/orders/purchases' ? [] : detailFixture),
      );
    }

    if (url.pathname === '/accounts/login') {
      return Promise.resolve(jsonResponse({ authenticated: true }));
    }

    return Promise.resolve(jsonResponse({}, 404));
  });
}

describe('protected storefront routes', () => {
  beforeEach(() => {
    document.cookie = 'XSRF-TOKEN=test-csrf-token; path=/';
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    redirectToUrlMock.mockClear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('renders checkout, purchases and order detail with session inside the global chrome', async () => {
    installFetch(() => true);
    const memoryRouter = createMemoryRouter(appRoutes, {
      initialEntries: ['/checkout/seller-1'],
    });

    render(<RouterProvider router={memoryRouter} />);

    expect(
      await screen.findByRole('heading', { name: 'Finalizar compra' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Friendly E-Shop')).toBeInTheDocument();
    expect(screen.getByRole('searchbox', { name: 'Buscar productos por nombre' })).toBeInTheDocument();

    await act(async () => {
      await memoryRouter.navigate('/compras');
    });

    expect(
      await screen.findByRole('heading', { name: 'Compras realizadas' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Friendly E-Shop')).toBeInTheDocument();

    await act(async () => {
      await memoryRouter.navigate('/pedidos/order-1');
    });

    expect(
      await screen.findByRole('heading', { name: 'Pedido order-1' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Friendly E-Shop')).toBeInTheDocument();
    expect(screen.getByRole('searchbox', { name: 'Buscar productos por nombre' })).toBeInTheDocument();
  });

  it.each([
    ['/checkout/seller-1', '/checkout/seller-1'],
    ['/compras', '/compras'],
    ['/pedidos/order-1', '/pedidos/order-1'],
  ])(
    'redirects anonymous visitors from %s to /auth with return_to and returns after login',
    async (entry, expectedReturnTo) => {
      installFetch(() => false);
      const user = userEvent.setup();
      const memoryRouter = createMemoryRouter(appRoutes, {
        initialEntries: [entry],
      });

      render(<RouterProvider router={memoryRouter} />);

      await waitFor(() => {
        expect(memoryRouter.state.location.pathname).toBe('/auth');
        expect(
          new URLSearchParams(memoryRouter.state.location.search).get('return_to'),
        ).toBe(expectedReturnTo);
      });
      expect(await screen.findByRole('heading', { name: 'Tu cuenta' })).toBeInTheDocument();

      await user.type(screen.getByLabelText('Correo electrónico'), 'ana@example.com');
      await user.type(screen.getByLabelText('Contraseña'), 'secret12');
      await user.click(
        screen.getAllByRole('button', { name: 'Entrar' }).find(
          (button) => button.closest('form') !== null,
        ) as HTMLButtonElement,
      );

      await waitFor(() => expect(redirectToUrlMock).toHaveBeenCalledWith(expectedReturnTo));
    },
  );
});
