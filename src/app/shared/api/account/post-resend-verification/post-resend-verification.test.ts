import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AccountApiError } from '../account-http';
import { postResendVerification } from './post-resend-verification';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function parsedRequestBody(body: BodyInit | null | undefined): unknown {
  return typeof body === 'string' ? (JSON.parse(body) as unknown) : null;
}

describe('postResendVerification', () => {
  beforeEach(() => {
    document.cookie = 'XSRF-TOKEN=test-csrf-token; path=/';
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('posts email and return_to and accepts success', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(null, { status: 202 }));

    await expect(
      postResendVerification({ email: 'ana@example.com', returnTo: '/shop/bazar-b7k2m9' }),
    ).resolves.toBeUndefined();

    expect(fetchMock).toHaveBeenCalledWith(
      'http://api.friendly-e-shop.test/accounts/verify-email/resend',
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
      email: 'ana@example.com',
      return_to: `${window.location.origin}/shop/bazar-b7k2m9`,
    });
  });

  it('propagates a 503 general error', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse({}, 503));

    const error = await postResendVerification({
      email: 'ana@example.com',
      returnTo: '/',
    }).catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(AccountApiError);
    expect(error).toMatchObject({ status: 503, code: null });
  });

  it('propagates network failures', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('network down'));

    await expect(
      postResendVerification({ email: 'ana@example.com', returnTo: '/' }),
    ).rejects.toThrow('network down');
  });

  it('rejects an invalid success response', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response('not-json', { status: 200 }),
    );

    await expect(
      postResendVerification({ email: 'ana@example.com', returnTo: '/' }),
    ).rejects.toThrow('Account response shape is invalid');
  });
});
