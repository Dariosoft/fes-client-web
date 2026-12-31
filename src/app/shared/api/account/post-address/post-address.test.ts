import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { postAddress } from './post-address';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function parsedRequestBody(body: BodyInit | null | undefined): unknown {
  return typeof body === 'string' ? (JSON.parse(body) as unknown) : null;
}

const createdAddress = {
  id: 'address-1',
  label: 'Casa',
  street: 'Av. Siempre Viva',
  number: '742',
  locality: 'Springfield',
  postalCode: '1234',
  province: 'Buenos Aires',
};

const request = {
  label: '  Casa  ',
  street: ' Av. Siempre Viva ',
  number: ' 742 ',
  locality: ' Springfield ',
  postalCode: ' 1234 ',
  province: ' Buenos Aires ',
};

describe('postAddress', () => {
  beforeEach(() => {
    document.cookie = 'XSRF-TOKEN=new-address-token; path=/';
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('posts the address with CSRF, cookies and trimmed fields', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(jsonResponse(createdAddress, 201));

    await expect(postAddress(request)).resolves.toEqual(createdAddress);
    expect(fetchMock).toHaveBeenCalledWith(
      'http://api.friendly-e-shop.test/accounts/addresses',
      expect.objectContaining({
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-XSRF-TOKEN': 'new-address-token',
        },
      }),
    );
    expect(parsedRequestBody(fetchMock.mock.calls[0]?.[1]?.body)).toEqual({
      label: 'Casa',
      street: 'Av. Siempre Viva',
      number: '742',
      locality: 'Springfield',
      postalCode: '1234',
      province: 'Buenos Aires',
    });
  });

  it('omits an empty label from the request body', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(jsonResponse({ ...createdAddress, label: null }));

    await postAddress({ ...request, label: '   ' });

    const body = parsedRequestBody(fetchMock.mock.calls[0]?.[1]?.body) as Record<
      string,
      unknown
    >;

    expect(body).toEqual({
      street: 'Av. Siempre Viva',
      number: '742',
      locality: 'Springfield',
      postalCode: '1234',
      province: 'Buenos Aires',
    });
    expect(body).not.toHaveProperty('label');
    expect(body).not.toHaveProperty('deliveryNotes');
  });

  it('omits the label when it is undefined', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(jsonResponse({ ...createdAddress, label: null }));

    await postAddress({ ...request, label: undefined });

    const body = parsedRequestBody(fetchMock.mock.calls[0]?.[1]?.body) as Record<
      string,
      unknown
    >;

    expect(body).not.toHaveProperty('label');
  });

  it('rejects an invalid created address response', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse({ id: 'address-1' }));

    await expect(postAddress(request)).rejects.toThrow('Address response shape is invalid');
  });

  it('propagates HTTP errors', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse({ code: 'VALIDATION_ERROR' }, 400),
    );

    await expect(postAddress(request)).rejects.toMatchObject({
      name: 'AccountApiError',
      status: 400,
      code: 'VALIDATION_ERROR',
    });
  });

  it('propagates network errors', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('network down'));

    await expect(postAddress(request)).rejects.toThrow('network down');
  });
});
