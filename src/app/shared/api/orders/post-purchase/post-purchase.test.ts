import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { postPurchase } from './post-purchase';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function parsedRequestBody(body: BodyInit | null | undefined): unknown {
  return typeof body === 'string' ? (JSON.parse(body) as unknown) : null;
}

const request = {
  tenantId: 'seller-1',
  items: [
    { productId: 'product-1', quantity: 2 },
    { productId: 'product-2', quantity: 1 },
  ],
  deliveryAddress: {
    label: '  ',
    street: 'Av. Siempre Viva',
    number: '742',
    locality: 'Springfield',
    postalCode: '1234',
    province: 'Buenos Aires',
  },
};

describe('postPurchase', () => {
  beforeEach(() => {
    document.cookie = 'XSRF-TOKEN=purchase-token; path=/';
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('posts the order with CSRF, credentials and omits empty delivery notes', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(jsonResponse({ id: 'order-1' }, 201));

    await expect(postPurchase({ ...request, deliveryNotes: '   ' })).resolves.toBe('order-1');
    expect(fetchMock).toHaveBeenCalledWith(
      'http://api.friendly-e-shop.test/orders/purchases',
      expect.objectContaining({
        method: 'POST',
        credentials: 'include',
        headers: {
          Accept: 'application/json',
          'X-XSRF-TOKEN': 'purchase-token',
          'Content-Type': 'application/json',
        },
      }),
    );
    const body = parsedRequestBody(fetchMock.mock.calls[0]?.[1]?.body) as Record<string, unknown>;

    expect(body).toEqual({
      tenantId: 'seller-1',
      items: [
        { productId: 'product-1', quantity: 2 },
        { productId: 'product-2', quantity: 1 },
      ],
      deliveryAddress: {
        street: 'Av. Siempre Viva',
        number: '742',
        locality: 'Springfield',
        postalCode: '1234',
        province: 'Buenos Aires',
      },
    });
    expect(body).not.toHaveProperty('deliveryNotes');
  });

  it('includes deliveryNotes and label when present', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse({ id: 'order-2' }));

    await postPurchase({
      ...request,
      deliveryAddress: { ...request.deliveryAddress, label: ' Casa ' },
      deliveryNotes: ' Entregar por la tarde ',
    });

    const body = parsedRequestBody(vi.mocked(fetch).mock.calls[0]?.[1]?.body) as Record<
      string,
      unknown
    >;

    expect(body.deliveryNotes).toBe('Entregar por la tarde');
    expect(body.deliveryAddress).toMatchObject({ label: 'Casa' });
  });

  it('rejects invalid create responses', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse({}));

    await expect(postPurchase(request)).rejects.toThrow(
      'Create order response shape is invalid',
    );
  });

  it('propagates HTTP and network errors', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(jsonResponse({ code: 'VALIDATION_ERROR' }, 422));

    await expect(postPurchase(request)).rejects.toMatchObject({
      name: 'OrdersApiError',
      status: 422,
      code: 'VALIDATION_ERROR',
    });

    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new Error('network down'));
    await expect(postPurchase(request)).rejects.toThrow('network down');
  });
});
