import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AccountApiError } from '../account-http';
import { postRegister } from './post-register';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function parsedRequestBody(body: BodyInit | null | undefined): unknown {
  return typeof body === 'string' ? (JSON.parse(body) as unknown) : null;
}

const validInput = {
  name: 'Ana',
  surname: 'Pérez',
  email: 'ana@example.com',
  password: 'secret12',
  returnTo: '/shop/bazar-b7k2m9?page=2#ofertas',
};

describe('postRegister', () => {
  beforeEach(() => {
    document.cookie = 'XSRF-TOKEN=test-csrf-token; path=/';
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('posts the registration with return_to and optional phone', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(jsonResponse({ created: true }, 201));

    await expect(
      postRegister({ ...validInput, phone: ' +54 11 5555-0000 ' }),
    ).resolves.toBeUndefined();

    expect(fetchMock).toHaveBeenCalledWith(
      'http://api.friendly-e-shop.test/accounts/register',
      expect.objectContaining({
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-XSRF-TOKEN': 'test-csrf-token',
        },
      }),
    );
    expect(parsedRequestBody(fetchMock.mock.calls[0]?.[1]?.body)).toEqual({
      firstName: 'Ana',
      lastName: 'Pérez',
      email: 'ana@example.com',
      password: 'secret12',
      phone: '+54 11 5555-0000',
      return_to: `${window.location.origin}/shop/bazar-b7k2m9?page=2#ofertas`,
    });
  });

  it.each([undefined, '', '   '])('omits an empty phone value %j', async (phone) => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse({}, 201));

    await postRegister({ ...validInput, phone });

    const body = parsedRequestBody(fetchMock.mock.calls[0]?.[1]?.body) as Record<
      string,
      unknown
    >;

    expect(body).not.toHaveProperty('phone');
    expect(body.return_to).toBe(
      `${window.location.origin}/shop/bazar-b7k2m9?page=2#ofertas`,
    );
  });

  it('propagates EMAIL_ALREADY_EXISTS', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse({ code: 'EMAIL_ALREADY_EXISTS' }, 409),
    );

    const error = await postRegister(validInput).catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(AccountApiError);
    expect(error).toMatchObject({ status: 409, code: 'EMAIL_ALREADY_EXISTS' });
  });

  it('propagates network and HTTP failures', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockRejectedValueOnce(new Error('network down'));

    await expect(postRegister(validInput)).rejects.toThrow('network down');

    fetchMock.mockResolvedValueOnce(jsonResponse({}, 503));

    await expect(postRegister(validInput)).rejects.toMatchObject({
      name: 'AccountApiError',
      status: 503,
      code: null,
    });
  });

  it('rejects an invalid success response', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response('not-json', { status: 201 }),
    );

    await expect(postRegister(validInput)).rejects.toThrow(
      'Account response shape is invalid',
    );
  });
});
