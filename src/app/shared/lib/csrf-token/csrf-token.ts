import { getApiBaseUrl } from '../../config/api-base-url';

export const CSRF_COOKIE_NAME = 'XSRF-TOKEN';
export const CSRF_HEADER_NAME = 'X-XSRF-TOKEN';
export const CSRF_SESSION_PATH = '/accounts/session';

let pendingCsrfTokenRequest: Promise<string | null> | null = null;

function readCookieValue(cookieName: string): string | null {
  for (const cookie of document.cookie.split(';')) {
    const separatorIndex = cookie.indexOf('=');

    if (separatorIndex === -1) {
      continue;
    }

    const name = cookie.slice(0, separatorIndex).trim();

    if (name !== cookieName) {
      continue;
    }

    const rawValue = cookie.slice(separatorIndex + 1).trim();

    return rawValue === '' ? null : decodeURIComponent(rawValue);
  }

  return null;
}

async function requestSessionForCsrfToken(): Promise<string | null> {
  await fetch(`${getApiBaseUrl()}${CSRF_SESSION_PATH}`, {
    credentials: 'include',
  });

  return readCookieValue(CSRF_COOKIE_NAME);
}

export async function getCsrfToken(): Promise<string> {
  const existingToken = readCookieValue(CSRF_COOKIE_NAME);

  if (existingToken !== null) {
    return existingToken;
  }

  pendingCsrfTokenRequest ??= requestSessionForCsrfToken().finally(() => {
    pendingCsrfTokenRequest = null;
  });

  const token = await pendingCsrfTokenRequest;

  if (token === null) {
    throw new Error('CSRF token cookie is missing');
  }

  return token;
}
