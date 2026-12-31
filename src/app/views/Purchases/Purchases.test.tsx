import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithCart } from '../../../test/render-with-cart';
import type { OrderSummary } from '../../shared/api/orders/types';
import { Purchases } from './Purchases';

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

const purchase: OrderSummary = {
  id: 'order-1',
  createdAt: '2026-12-31T14:00:00Z',
  shopName: 'Bazar del Sur',
  status: 'SHIPPED',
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
  totalsByCurrency: [{ currency: 'ARS', total: 2000 }],
};

function LocationProbe() {
  const location = useLocation();

  return <p data-testid="purchases-location">{location.pathname}</p>;
}

describe('Purchases', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('shows a loading state and then the purchases list', async () => {
    let resolveFetch: (response: Response) => void = () => undefined;
    const pending = new Promise<Response>((resolve) => {
      resolveFetch = resolve;
    });

    vi.spyOn(globalThis, 'fetch').mockReturnValue(pending);
    renderWithCart(<Purchases />, { withCartProvider: false });

    expect(screen.getByRole('status')).toHaveTextContent('Cargando compras…');

    resolveFetch(jsonResponse([purchase]));

    expect(await screen.findByRole('heading', { name: 'Pedido order-1' })).toBeInTheDocument();
    expect(screen.getByText('2 × Zapatillas urbanas')).toBeInTheDocument();
    expect(screen.getByText('Enviado')).toBeInTheDocument();
  });

  it('fetches with credentials and a signal', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse([]));

    renderWithCart(<Purchases />, { withCartProvider: false });

    await screen.findByRole('heading', { name: 'Todavía no tenés compras realizadas' });
    expect(fetchMock).toHaveBeenCalledWith(
      'http://api.friendly-e-shop.test/orders/purchases',
      expect.objectContaining({
        headers: { Accept: 'application/json' },
        credentials: 'include',
      }),
    );
    expect(fetchMock.mock.calls[0]?.[1]?.signal).toBeInstanceOf(AbortSignal);
  });

  it('shows the empty state in Spanish', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse({ items: [] }));

    renderWithCart(<Purchases />, { withCartProvider: false });

    expect(
      await screen.findByRole('heading', { name: 'Todavía no tenés compras realizadas' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Cuando envíes un pedido por WhatsApp lo vas a ver acá.'),
    ).toBeInTheDocument();
  });

  it('shows an error and retries the request', async () => {
    let attempts = 0;
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(() => {
      attempts += 1;

      return Promise.resolve(
        attempts === 1
          ? jsonResponse({ code: 'SERVER_ERROR' }, 500)
          : jsonResponse([purchase]),
      );
    });
    const user = userEvent.setup();

    renderWithCart(<Purchases />, { withCartProvider: false });

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Ocurrió un error al procesar la solicitud',
    );

    await user.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(await screen.findByRole('heading', { name: 'Pedido order-1' })).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('aborts the in-flight request on unmount', async () => {
    let capturedSignal: AbortSignal | undefined;

    vi.spyOn(globalThis, 'fetch').mockImplementation((input, init) => {
      const url = toUrl(input);

      expect(url.pathname).toBe('/orders/purchases');
      capturedSignal = init?.signal ?? undefined;

      return new Promise<Response>(() => undefined);
    });

    const { unmount } = renderWithCart(<Purchases />, { withCartProvider: false });

    await waitFor(() => expect(capturedSignal).toBeDefined());
    expect(capturedSignal?.aborted).toBe(false);

    unmount();

    expect(capturedSignal?.aborted).toBe(true);
  });

  it('navigates to the order detail when selecting a purchase', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse([purchase]));
    const user = userEvent.setup();

    renderWithCart(
      <>
        <Purchases />
        <LocationProbe />
      </>,
      { withCartProvider: false },
    );

    await user.click(
      await screen.findByRole('link', { name: 'Ver detalle del pedido order-1' }),
    );

    await waitFor(() =>
      expect(screen.getByTestId('purchases-location')).toHaveTextContent('/pedidos/order-1'),
    );
  });
});
