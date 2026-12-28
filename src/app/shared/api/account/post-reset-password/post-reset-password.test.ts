import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AccountApiError } from '../account-http';
import { postResetPassword } from './post-reset-password';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function parsedRequestBody(body: BodyInit | null | undefined): unknown {
  return typeof body === 'string' ? (JSON.parse(body) as unknown) : null;
}

describe('postResetPassword', () => {
  beforeEach(() => {
    document.cookie = 'XSRF-TOKEN=test-csrf-token; path=/';
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('posts only token and password and extracts the optional return_to', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(jsonResponse({ return_to: '/shop/bazar-b7k2m9' }));

    await expect(
      postResetPassword({ token: 'reset-token', password: 'new-secret' }),
    ).resolves.toEqual({ returnTo: '/shop/bazar-b7k2m9' });

    expect(fetchMock).toHaveBeenCalledWith(
      'http://api.friendly-e-shop.test/accounts/password/reset',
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
      token: 'reset-token',
      password: 'new-secret',
    });
  });

  it('returns a null return target when the response omits return_to', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse({}));

    await expect(
      postResetPassword({ token: 'reset-token', password: 'new-secret' }),
    ).resolves.toEqual({ returnTo: null });
  });

  it.each(['INVALID_TOKEN', 'EXPIRED_TOKEN'])(
    'propagates the %s token error',
    async (code) => {
      vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse({ error: code }, 400));

      const error = await postResetPassword({
        token: 'reset-token',
        password: 'new-secret',
      }).catch((caught: unknown) => caught);

      expect(error).toBeInstanceOf(AccountApiError);
      expect(error).toMatchObject({ status: 400, code });
    },
  );

  it('rejects an invalid return_to type', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse({ return_to: false }));

    await expect(
      postResetPassword({ token: 'reset-token', password: 'new-secret' }),
    ).rejects.toThrow('Account response shape is invalid');
  });

  it('rejects an invalid success response', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response('not-json', { status: 200 }),
    );

    await expect(
      postResetPassword({ token: 'reset-token', password: 'new-secret' }),
    ).rejects.toThrow('Account response shape is invalid');
  });
});
