import { afterEach, describe, expect, it, vi } from 'vitest';
import { getOrderDetail } from './get-order-detail';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

const detail = {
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
      stock: 2,
    },
  ],
  totalsByCurrency: [{ currency: 'ARS', total: 1000 }],
  status: 'PLACED',
  deliveryAddress: {
    street: 'Av. Siempre Viva',
    number: '742',
    locality: 'Springfield',
    postalCode: '1234',
    province: 'Buenos Aires',
  },
  deliveryNotes: null,
  permissions: ['ACCEPT'],
  timeline: [
    { eventType: 'PLACED', occurredAt: '2026-12-31T14:00:00Z', actorRole: 'BUYER' },
  ],
  viewerRole: 'SELLER',
};

describe('getOrderDetail', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('gets the detail with encoded orderId and credentials', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse(detail));
    const controller = new AbortController();

    await expect(
      getOrderDetail('order/../1', { signal: controller.signal }),
    ).resolves.toEqual(detail);
    expect(fetchMock).toHaveBeenCalledWith(
      'http://api.friendly-e-shop.test/orders/purchases/order%2F..%2F1',
      {
        headers: { Accept: 'application/json' },
        credentials: 'include',
        signal: controller.signal,
      },
    );
  });

  it('rejects invalid detail payloads', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse({ ...detail, permissions: ['UNKNOWN'] }),
    );

    await expect(getOrderDetail('order-1')).rejects.toThrow(
      'Order detail response shape is invalid',
    );
  });

  it('propagates 404 and 403 errors', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      jsonResponse({ code: 'ORDER_NOT_FOUND' }, 404),
    );

    await expect(getOrderDetail('missing')).rejects.toMatchObject({
      name: 'OrdersApiError',
      status: 404,
      code: 'ORDER_NOT_FOUND',
    });

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      jsonResponse({ code: 'FORBIDDEN' }, 403),
    );

    await expect(getOrderDetail('forbidden')).rejects.toMatchObject({
      name: 'OrdersApiError',
      status: 403,
      code: 'FORBIDDEN',
    });
  });
});
