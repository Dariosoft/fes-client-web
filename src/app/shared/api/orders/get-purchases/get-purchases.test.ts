import { afterEach, describe, expect, it, vi } from 'vitest';
import { OrdersApiError } from '../orders-http';
import { getPurchases } from './get-purchases';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

const summary = {
  id: 'order-1',
  createdAt: '2026-12-31T14:00:00Z',
  shopName: 'Bazar del Sur',
  items: [
    {
      productId: 'product-1',
      name: 'Zapatillas urbanas',
      unitPrice: 1000,
      currency: 'ARS',
      quantity: 1,
      stock: 2,
    },
  ],
  totalsByCurrency: [{ currency: 'ARS', total: 1000 }],
  status: 'PLACED',
};

describe('getPurchases', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('gets purchases with credentials and normalizes an array', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse([summary]));
    const controller = new AbortController();

    await expect(getPurchases({ signal: controller.signal })).resolves.toEqual([summary]);
    expect(fetchMock).toHaveBeenCalledWith(
      'http://api.friendly-e-shop.test/orders/purchases',
      {
        headers: { Accept: 'application/json' },
        credentials: 'include',
        signal: controller.signal,
      },
    );
  });

  it('normalizes an { items } response', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse({ items: [summary] }));

    await expect(getPurchases()).resolves.toEqual([summary]);
  });

  it('rejects an invalid list response', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse([{ id: 'order-1' }]));

    await expect(getPurchases()).rejects.toThrow('Purchases response shape is invalid');
  });

  it('propagates HTTP and network errors', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(jsonResponse({ code: 'UNAUTHORIZED' }, 401));

    await expect(getPurchases()).rejects.toMatchObject({
      name: 'OrdersApiError',
      status: 401,
      code: 'UNAUTHORIZED',
    });
    expect(new OrdersApiError(401, 'UNAUTHORIZED')).toBeInstanceOf(Error);

    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new Error('network down'));
    await expect(getPurchases()).rejects.toThrow('network down');
  });
});
