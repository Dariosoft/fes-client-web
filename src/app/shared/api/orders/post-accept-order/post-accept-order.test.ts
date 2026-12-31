import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildOrderDetail, jsonResponse } from '../test-fixtures';
import { postAcceptOrder } from './post-accept-order';

describe('postAcceptOrder', () => {
  beforeEach(() => {
    document.cookie = 'XSRF-TOKEN=t10-token; path=/';
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('posts accept to the sales path with CSRF and credentials', async () => {
    const detail = buildOrderDetail();
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(jsonResponse(detail));

    await expect(postAcceptOrder('order/1')).resolves.toEqual(detail);
    expect(fetchMock).toHaveBeenCalledWith(
      'http://api.friendly-e-shop.test/orders/sales/order%2F1/accept',
      expect.objectContaining({
        method: 'POST',
        credentials: 'include',
        headers: {
          Accept: 'application/json',
          'X-XSRF-TOKEN': 't10-token',
        },
      }),
    );
  });

  it('accepts an empty response', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, { status: 204 }));

    await expect(postAcceptOrder('order-1')).resolves.toBeNull();
  });

  it('rejects an invalid response and propagates errors', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(jsonResponse({}));
    await expect(postAcceptOrder('order-1')).rejects.toThrow(
      'Order detail response shape is invalid',
    );

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(jsonResponse({ code: 'FORBIDDEN' }, 403));
    await expect(postAcceptOrder('order-1')).rejects.toMatchObject({
      status: 403,
      code: 'FORBIDDEN',
    });
  });
});
