import { getApiBaseUrl } from '../../../config/api-base-url';
import { ACCOUNT_CSRF, ACCOUNT_PATHS } from '../constants';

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
  await fetch(`${getApiBaseUrl()}${ACCOUNT_PATHS.session}`, {
    credentials: 'include',
  });

  return readCookieValue(ACCOUNT_CSRF.cookieName);
}

export async function getCsrfToken(): Promise<string> {
  const existingToken = readCookieValue(ACCOUNT_CSRF.cookieName);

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
