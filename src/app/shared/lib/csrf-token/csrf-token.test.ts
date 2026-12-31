import { afterEach, describe, expect, it, vi } from 'vitest';
import { postAccountJson } from '../../api/account/account-http';
import { ACCOUNT_PATHS } from '../../api/account/constants';
import { CSRF_COOKIE_NAME, CSRF_HEADER_NAME, getCsrfToken } from './csrf-token';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function clearCookies(): void {
  for (const cookie of document.cookie.split(';')) {
    const separatorIndex = cookie.indexOf('=');

    if (separatorIndex === -1) {
      continue;
    }

    const name = cookie.slice(0, separatorIndex).trim();

    document.cookie = `${name}=; Max-Age=0; path=/`;
  }
}

describe('getCsrfToken', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    clearCookies();
  });

  it('reads the existing XSRF-TOKEN cookie without requesting the session', async () => {
    document.cookie = `${CSRF_COOKIE_NAME}=cookie-token; path=/`;
    const fetchMock = vi.spyOn(globalThis, 'fetch');

    await expect(getCsrfToken()).resolves.toBe('cookie-token');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('parses multiple cookies, values with equals signs and encoded values', async () => {
    document.cookie = 'fes_session=abc; path=/';
    document.cookie = `${CSRF_COOKIE_NAME}=token%3Dwith%2Fvalue%2Bplus=raw; path=/`;
    document.cookie = 'other=value=with=equals; path=/';

    await expect(getCsrfToken()).resolves.toBe('token=with/value+plus=raw');
  });

  it('requests the session with credentials when the cookie is missing', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(() => {
      document.cookie = `${CSRF_COOKIE_NAME}=from-session; path=/`;

      return Promise.resolve(jsonResponse({ authenticated: false }));
    });

    await expect(getCsrfToken()).resolves.toBe('from-session');
    expect(fetchMock).toHaveBeenCalledWith(
      `http://api.friendly-e-shop.test${ACCOUNT_PATHS.session}`,
      { credentials: 'include' },
    );
  });

  it('shares one session request across concurrent callers', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    let resolveFetch: (response: Response) => void = () => undefined;
    const pending = new Promise<Response>((resolve) => {
      resolveFetch = resolve;
    });
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockReturnValue(pending);

    const firstToken = getCsrfToken();
    const secondToken = getCsrfToken();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    document.cookie = `${CSRF_COOKIE_NAME}=shared-token; path=/`;
    resolveFetch(jsonResponse({ authenticated: false }));

    await expect(Promise.all([firstToken, secondToken])).resolves.toEqual([
      'shared-token',
      'shared-token',
    ]);
  });

  it('throws a clear error when the cookie is still missing after the session request', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(jsonResponse({ authenticated: false }));

    await expect(getCsrfToken()).rejects.toThrow('CSRF token cookie is missing');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('propagates a session request failure', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('network down'));

    await expect(getCsrfToken()).rejects.toThrow('network down');
  });

  it('sends the token in the X-XSRF-TOKEN header for account POST requests', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    document.cookie = `${CSRF_COOKIE_NAME}=header-token; path=/`;
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(null, { status: 204 }));

    await postAccountJson(ACCOUNT_PATHS.login, { email: 'ana@example.com', password: 'secret12' });

    expect(fetchMock).toHaveBeenCalledWith(
      `http://api.friendly-e-shop.test${ACCOUNT_PATHS.login}`,
      expect.objectContaining({
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          [CSRF_HEADER_NAME]: 'header-token',
        },
      }),
    );
  });
});
