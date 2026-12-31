import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  getOrdersResponse,
  mutateOrders,
  OrdersApiError,
  readOptionalOrdersJson,
  throwOrdersError,
} from './orders-http';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('orders-http', () => {
  beforeEach(() => {
    document.cookie = 'XSRF-TOKEN=orders-token; path=/';
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('performs authenticated GET requests with Accept JSON', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse({ items: [] }));
    const controller = new AbortController();

    const response = await getOrdersResponse('/orders/purchases', { signal: controller.signal });

    expect(response.ok).toBe(true);
    expect(fetchMock).toHaveBeenCalledWith(
      'http://api.friendly-e-shop.test/orders/purchases',
      {
        headers: { Accept: 'application/json' },
        credentials: 'include',
        signal: controller.signal,
      },
    );
  });

  it('performs POST and PUT requests with CSRF and credentials', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(null, { status: 204 }));

    await mutateOrders('POST', '/orders/sales/order-1/accept');
    await mutateOrders('PUT', '/orders/sales/order-1/items', {
      items: [{ productId: 'product-1', quantity: 2 }],
    });

    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      'http://api.friendly-e-shop.test/orders/sales/order-1/accept',
      {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'X-XSRF-TOKEN': 'orders-token',
        },
        credentials: 'include',
        body: undefined,
      },
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      'http://api.friendly-e-shop.test/orders/sales/order-1/items',
      {
        method: 'PUT',
        headers: {
          Accept: 'application/json',
          'X-XSRF-TOKEN': 'orders-token',
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ items: [{ productId: 'product-1', quantity: 2 }] }),
      },
    );
  });

  it('throws OrdersApiError with status, code and backend message for HTTP errors', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse({ code: 'ORDER_NOT_FOUND', message: 'Order missing' }, 404),
    );

    const error = await getOrdersResponse('/orders/purchases/missing').catch(
      (caught: unknown) => caught,
    );

    expect(error).toBeInstanceOf(OrdersApiError);
    expect(error).toMatchObject({
      name: 'OrdersApiError',
      status: 404,
      code: 'ORDER_NOT_FOUND',
      backendMessage: 'Order missing',
    });
  });

  it('parses error codes from nested error values and ignores non-JSON bodies', async () => {
    const nested = await throwOrdersError(jsonResponse({ error: { code: 'FORBIDDEN' } }, 403)).catch(
      (caught: unknown) => caught,
    );
    const plain = await throwOrdersError(
      new Response('not json', { status: 500 }),
    ).catch((caught: unknown) => caught);

    expect(nested).toMatchObject({ status: 403, code: 'FORBIDDEN' });
    expect(plain).toMatchObject({ status: 500, code: null, backendMessage: null });
  });

  it('reads an optional JSON body and rejects invalid JSON', async () => {
    await expect(readOptionalOrdersJson(new Response(null, { status: 204 }))).resolves.toBeNull();
    await expect(
      readOptionalOrdersJson(jsonResponse({ id: 'order-1' })),
    ).resolves.toEqual({ id: 'order-1' });
    await expect(
      readOptionalOrdersJson(new Response('not-json', { status: 200 })),
    ).rejects.toThrow('Orders response shape is invalid');
  });

  it('propagates network failures', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('network down'));

    await expect(getOrdersResponse('/orders/purchases')).rejects.toThrow('network down');
  });
});
