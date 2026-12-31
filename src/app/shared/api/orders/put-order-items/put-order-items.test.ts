import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildOrderDetail, jsonResponse } from '../test-fixtures';
import { putOrderItems } from './put-order-items';

function parsedRequestBody(body: BodyInit | null | undefined): unknown {
  return typeof body === 'string' ? (JSON.parse(body) as unknown) : null;
}

describe('putOrderItems', () => {
  beforeEach(() => {
    document.cookie = 'XSRF-TOKEN=t10-token; path=/';
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('puts items to the sales path with CSRF and the exact items body', async () => {
    const detail = buildOrderDetail();
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(jsonResponse(detail));

    await expect(
      putOrderItems('order/1', {
        items: [
          { productId: 'product-1', quantity: 2 },
          { productId: 'product-2', quantity: 1 },
        ],
      }),
    ).resolves.toEqual(detail);
    expect(fetchMock).toHaveBeenCalledWith(
      'http://api.friendly-e-shop.test/orders/sales/order%2F1/items',
      expect.objectContaining({
        method: 'PUT',
        credentials: 'include',
        headers: {
          Accept: 'application/json',
          'X-XSRF-TOKEN': 't10-token',
          'Content-Type': 'application/json',
        },
      }),
    );
    expect(parsedRequestBody(fetchMock.mock.calls[0]?.[1]?.body)).toEqual({
      items: [
        { productId: 'product-1', quantity: 2 },
        { productId: 'product-2', quantity: 1 },
      ],
    });
  });

  it('accepts an empty response and rejects invalid payloads', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(new Response(null, { status: 204 }));
    await expect(putOrderItems('order-1', { items: [] })).resolves.toBeNull();

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(jsonResponse({ items: [] }));
    await expect(putOrderItems('order-1', { items: [] })).rejects.toThrow(
      'Order detail response shape is invalid',
    );
  });

  it('propagates HTTP errors', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse({ code: 'VALIDATION_ERROR' }, 400));

    await expect(putOrderItems('order-1', { items: [] })).rejects.toMatchObject({
      status: 400,
      code: 'VALIDATION_ERROR',
    });
  });
});
