import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildOrderDetail, jsonResponse } from '../test-fixtures';
import { postShipOrder } from './post-ship-order';

describe('postShipOrder', () => {
  beforeEach(() => {
    document.cookie = 'XSRF-TOKEN=t10-token; path=/';
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('posts ship to the sales path with CSRF and credentials', async () => {
    const detail = buildOrderDetail({ status: 'SHIPPED' });
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(jsonResponse(detail));

    await expect(postShipOrder('order/1')).resolves.toEqual(detail);
    expect(fetchMock).toHaveBeenCalledWith(
      'http://api.friendly-e-shop.test/orders/sales/order%2F1/ship',
      {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'X-XSRF-TOKEN': 't10-token',
        },
        credentials: 'include',
        body: undefined,
      },
    );
  });

  it('accepts an empty response and rejects invalid payloads', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(new Response(null, { status: 204 }));
    await expect(postShipOrder('order-1')).resolves.toBeNull();

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(jsonResponse({ status: 'SHIPPED' }));
    await expect(postShipOrder('order-1')).rejects.toThrow(
      'Order detail response shape is invalid',
    );
  });

  it('propagates network errors', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('network down'));

    await expect(postShipOrder('order-1')).rejects.toThrow('network down');
  });
});
