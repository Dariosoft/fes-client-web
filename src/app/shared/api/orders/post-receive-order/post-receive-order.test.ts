import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { OrdersApiError } from '../orders-http';
import { buildOrderDetail, jsonResponse } from '../test-fixtures';
import { postReceiveOrder } from './post-receive-order';

describe('postReceiveOrder', () => {
  beforeEach(() => {
    document.cookie = 'XSRF-TOKEN=t10-token; path=/';
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('posts receive with CSRF and credentials and returns empty as null', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(null, { status: 204 }));

    await expect(postReceiveOrder('order/1')).resolves.toBeNull();
    expect(fetchMock).toHaveBeenCalledWith(
      'http://api.friendly-e-shop.test/orders/purchases/order%2F1/receive',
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

  it('returns the updated detail when present', async () => {
    const detail = buildOrderDetail({ status: 'RECEIVED', permissions: [] });
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse(detail));

    await expect(postReceiveOrder('order-1')).resolves.toEqual(detail);
  });

  it('rejects an invalid detail payload', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse({ status: 'RECEIVED' }));

    await expect(postReceiveOrder('order-1')).rejects.toThrow(
      'Order detail response shape is invalid',
    );
  });

  it('propagates HTTP errors', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse({ code: 'CONFLICT' }, 409));
    const error = await postReceiveOrder('order-1').catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(OrdersApiError);
    expect(error).toMatchObject({ status: 409, code: 'CONFLICT' });
  });
});
