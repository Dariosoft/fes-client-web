import { afterEach, describe, expect, it, vi } from 'vitest';
import { AccountApiError } from '../account-http';
import { getAddresses } from './get-addresses';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

const address = {
  id: 'address-1',
  label: 'Casa',
  street: 'Av. Siempre Viva',
  number: '742',
  locality: 'Springfield',
  postalCode: '1234',
  province: 'Buenos Aires',
};

describe('getAddresses', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('gets addresses with credentials and normalizes an array response', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(jsonResponse([address, { ...address, id: 'address-2', label: null }]));

    await expect(getAddresses()).resolves.toEqual([
      address,
      { ...address, id: 'address-2', label: null },
    ]);
    expect(fetchMock).toHaveBeenCalledWith(
      'http://api.friendly-e-shop.test/accounts/addresses',
      {
        headers: { Accept: 'application/json' },
        credentials: 'include',
      },
    );
  });

  it('normalizes an { items } response', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse({ items: [address] }));

    await expect(getAddresses()).resolves.toEqual([address]);
  });

  it('rejects invalid address payloads', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse([{ id: 'address-1' }]));

    await expect(getAddresses()).rejects.toThrow('Addresses response shape is invalid');
  });

  it('rejects a response without a list', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse({ data: [] }));

    await expect(getAddresses()).rejects.toThrow('Addresses response shape is invalid');
  });

  it('rejects a non-empty label or missing required field', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse([{ ...address, province: '' }]),
    );

    await expect(getAddresses()).rejects.toThrow('Addresses response shape is invalid');
  });

  it('propagates HTTP errors as AccountApiError', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(() =>
      Promise.resolve(jsonResponse({ code: 'VALIDATION_ERROR' }, 400)),
    );

    await expect(getAddresses()).rejects.toMatchObject({
      name: 'AccountApiError',
      status: 400,
      code: 'VALIDATION_ERROR',
    });

    const error = await getAddresses().catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(AccountApiError);
  });

  it('propagates network errors', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('network down'));

    await expect(getAddresses()).rejects.toThrow('network down');
  });
});
