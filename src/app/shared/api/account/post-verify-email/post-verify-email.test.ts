import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AccountApiError } from '../account-http';
import { postVerifyEmail } from './post-verify-email';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function parsedRequestBody(body: BodyInit | null | undefined): unknown {
  return typeof body === 'string' ? (JSON.parse(body) as unknown) : null;
}

describe('postVerifyEmail', () => {
  beforeEach(() => {
    document.cookie = 'XSRF-TOKEN=test-csrf-token; path=/';
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('posts the token and extracts the optional return_to', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(jsonResponse({ return_to: '/shop/bazar-b7k2m9?page=2#ofertas' }));

    await expect(postVerifyEmail({ token: 'token-123' })).resolves.toEqual({
      returnTo: '/shop/bazar-b7k2m9?page=2#ofertas',
    });

    expect(fetchMock).toHaveBeenCalledWith(
      'http://api.friendly-e-shop.test/accounts/verify-email',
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
      token: 'token-123',
    });
  });

  it('returns a null return target when the response omits return_to', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse({}));

    await expect(postVerifyEmail({ token: 'token-123' })).resolves.toEqual({
      returnTo: null,
    });
  });

  it.each(['INVALID_TOKEN', 'EXPIRED_TOKEN'])(
    'propagates the %s token error',
    async (code) => {
      vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse({ code }, 400));

      const error = await postVerifyEmail({ token: 'token-123' }).catch(
        (caught: unknown) => caught,
      );

      expect(error).toBeInstanceOf(AccountApiError);
      expect(error).toMatchObject({ status: 400, code });
    },
  );

  it('rejects an invalid return_to type', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse({ return_to: 42 }));

    await expect(postVerifyEmail({ token: 'token-123' })).rejects.toThrow(
      'Account response shape is invalid',
    );
  });

  it('rejects an invalid success response', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response('not-json', { status: 200 }),
    );

    await expect(postVerifyEmail({ token: 'token-123' })).rejects.toThrow(
      'Account response shape is invalid',
    );
  });
});
