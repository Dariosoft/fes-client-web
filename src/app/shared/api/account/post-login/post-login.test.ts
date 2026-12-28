import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AccountApiError } from '../account-http';
import { postLogin } from './post-login';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function parsedRequestBody(body: BodyInit | null | undefined): unknown {
  return typeof body === 'string' ? (JSON.parse(body) as unknown) : null;
}

describe('postLogin', () => {
  beforeEach(() => {
    document.cookie = 'XSRF-TOKEN=test-csrf-token; path=/';
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('posts the credentials with include cookies and without return_to', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(jsonResponse({ authenticated: true }, 200));

    await expect(
      postLogin({ email: 'ana@example.com', password: 'secret12' }),
    ).resolves.toBeUndefined();

    expect(fetchMock).toHaveBeenCalledWith(
      'http://api.friendly-e-shop.test/accounts/login',
      expect.objectContaining({
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-XSRF-TOKEN': 'test-csrf-token',
        },
      }),
    );
    const body = parsedRequestBody(fetchMock.mock.calls[0]?.[1]?.body);

    expect(body).toEqual({ email: 'ana@example.com', password: 'secret12' });
    expect(body).not.toHaveProperty('return_to');
  });

  it('accepts an empty success body', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, { status: 204 }));

    await expect(
      postLogin({ email: 'ana@example.com', password: 'secret12' }),
    ).resolves.toBeUndefined();
  });

  it('propagates INVALID_CREDENTIALS', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse({ code: 'INVALID_CREDENTIALS' }, 401),
    );

    await expect(
      postLogin({ email: 'ana@example.com', password: 'wrongpass' }),
    ).rejects.toMatchObject({
      name: 'AccountApiError',
      status: 401,
      code: 'INVALID_CREDENTIALS',
    });
  });

  it('propagates EMAIL_NOT_VERIFIED', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse({ error: 'EMAIL_NOT_VERIFIED' }, 403),
    );

    const error = await postLogin({ email: 'ana@example.com', password: 'secret12' }).catch(
      (caught: unknown) => caught,
    );

    expect(error).toBeInstanceOf(AccountApiError);
    expect(error).toMatchObject({ status: 403, code: 'EMAIL_NOT_VERIFIED' });
  });

  it('rejects invalid success responses', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response('not-json', { status: 200 }),
    );

    await expect(
      postLogin({ email: 'ana@example.com', password: 'secret12' }),
    ).rejects.toThrow('Account response shape is invalid');
  });

  it('rejects a non-object success response', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse([], 200));

    await expect(
      postLogin({ email: 'ana@example.com', password: 'secret12' }),
    ).rejects.toThrow('Account response shape is invalid');
  });
});
