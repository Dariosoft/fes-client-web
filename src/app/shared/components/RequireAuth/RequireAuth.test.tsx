import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithCart } from '../../../../test/render-with-cart';
import { RequireAuth } from './RequireAuth';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function LocationProbe() {
  const location = useLocation();

  return <p data-testid="location">{`${location.pathname}${location.search}`}</p>;
}

function renderProtected(entry: string, path: string) {
  return renderWithCart(
    <Routes>
      <Route
        path={path}
        element={
          <RequireAuth>
            <h1>Contenido privado</h1>
          </RequireAuth>
        }
      />
      <Route path="*" element={<LocationProbe />} />
    </Routes>,
    { initialEntries: [entry], withCartProvider: false },
  );
}

describe('RequireAuth', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('shows an accessible loading state and renders children when authenticated', async () => {
    let resolveFetch: (response: Response) => void = () => undefined;
    const pending = new Promise<Response>((resolve) => {
      resolveFetch = resolve;
    });
    vi.spyOn(globalThis, 'fetch').mockReturnValue(pending);

    renderProtected('/checkout/seller-1', '/checkout/:sellerAccountId');

    expect(screen.getByRole('status')).toHaveTextContent('Comprobando sesión');
    resolveFetch(
      jsonResponse({ authenticated: true, id: 'acc-1', email: 'a@b.c', name: 'Ana' }),
    );
    expect(
      await screen.findByRole('heading', { name: 'Contenido privado' }),
    ).toBeInTheDocument();
  });

  it.each([
    ['/checkout/seller-1', '/checkout/:sellerAccountId', '/checkout/seller-1'],
    ['/compras', '/compras', '/compras'],
    ['/pedidos/order-1', '/pedidos/:orderId', '/pedidos/order-1'],
    [
      '/checkout/seller-1?name=mesa',
      '/checkout/:sellerAccountId',
      '/checkout/seller-1?name=mesa',
    ],
  ])(
    'redirects anonymous visitors from %s preserving the return_to path',
    async (entry, path, expected) => {
      vi.spyOn(globalThis, 'fetch').mockResolvedValue(
        jsonResponse({ authenticated: false }),
      );

      renderProtected(entry, path);

      let params = new URLSearchParams();

      await waitFor(() => {
        const location = screen.getByTestId('location').textContent ?? '';

        if (!location.startsWith('/auth?')) {
          throw new Error(`Unexpected location: ${location}`);
        }

        params = new URLSearchParams(location.split('?')[1]);
        expect(params.get('return_to')).toBe(expected);
      });
      expect(
        screen.queryByRole('heading', { name: 'Contenido privado' }),
      ).not.toBeInTheDocument();
    },
  );

  it('shows an error with retry when the session is unreachable and preserves the route', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockRejectedValueOnce(new Error('network down'))
      .mockResolvedValueOnce(
        jsonResponse({ authenticated: true, id: 'acc-1', email: 'a@b.c', name: 'Ana' }),
      );

    const user = userEvent.setup();

    renderProtected('/pedidos/order-1', '/pedidos/:orderId');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se pudo comprobar la sesión',
    );

    await user.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(
      await screen.findByRole('heading', { name: 'Contenido privado' }),
    ).toBeInTheDocument();
    expect(screen.queryByTestId('location')).not.toBeInTheDocument();
  });
});
