export const AUTH_PREVIOUS_URL_STATE_KEY = 'previousUrl';
export const AUTH_PREVIOUS_URL_QUERY_PARAM = 'previous_url';
export const AUTH_RETURN_TO_STATE_KEY = 'returnTo';
export const AUTH_RETURN_TO_QUERY_PARAM = 'return_to';
export const AUTH_MODE_QUERY_PARAM = 'mode';
export const AUTH_MODE_FORGOT_VALUE = 'forgot';
export const DEFAULT_AUTH_RETURN_URL = '/';

type LocationLike = Pick<Location, 'pathname' | 'search' | 'hash'>;

export function capturePreviousUrl(location: LocationLike = window.location): string {
  const url = `${location.pathname}${location.search}${location.hash}`;

  return url === '' ? DEFAULT_AUTH_RETURN_URL : url;
}

function readPreviousUrlFromState(state: unknown): string | null {
  if (typeof state !== 'object' || state === null) {
    return null;
  }

  const value = (state as Record<string, unknown>)[AUTH_PREVIOUS_URL_STATE_KEY];

  return typeof value === 'string' && value !== '' ? value : null;
}

function readReturnToFromState(state: unknown): string | null {
  if (typeof state !== 'object' || state === null) {
    return null;
  }

  const record = state as Record<string, unknown>;
  const value = record[AUTH_RETURN_TO_STATE_KEY] ?? record[AUTH_RETURN_TO_QUERY_PARAM];

  return typeof value === 'string' && value !== '' ? value : null;
}

export function readPreviousUrl(
  state: unknown,
  search: string = window.location.search,
): string | null {
  const fromState = readPreviousUrlFromState(state);

  if (fromState !== null) {
    return fromState;
  }

  const fromQuery = new URLSearchParams(search).get(AUTH_PREVIOUS_URL_QUERY_PARAM);

  return fromQuery === null || fromQuery === '' ? null : fromQuery;
}

export function readReturnTo(
  state: unknown,
  search: string = window.location.search,
): string | null {
  const fromState = readReturnToFromState(state);

  if (fromState !== null) {
    return fromState;
  }

  const fromQuery = new URLSearchParams(search).get(AUTH_RETURN_TO_QUERY_PARAM);

  return fromQuery === null || fromQuery === '' ? null : fromQuery;
}

export function readAuthReturnTarget(
  state: unknown,
  search: string = window.location.search,
): string | null {
  return readReturnTo(state, search) ?? readPreviousUrl(state, search);
}

export function buildAuthRedirectPath(returnTo: string | null): string {
  if (returnTo === null || returnTo === '') {
    return '/auth';
  }

  const params = new URLSearchParams();

  params.set(AUTH_RETURN_TO_QUERY_PARAM, returnTo);

  return `/auth?${params.toString()}`;
}

export function buildAuthPath(previousUrl: string | null): string {
  if (previousUrl === null || previousUrl === '') {
    return '/auth';
  }

  const params = new URLSearchParams();

  params.set(AUTH_PREVIOUS_URL_QUERY_PARAM, previousUrl);

  return `/auth?${params.toString()}`;
}

export function buildForgotPasswordPath(previousUrl: string | null): string {
  const params = new URLSearchParams();

  params.set(AUTH_MODE_QUERY_PARAM, AUTH_MODE_FORGOT_VALUE);

  if (previousUrl !== null && previousUrl !== '') {
    params.set(AUTH_PREVIOUS_URL_QUERY_PARAM, previousUrl);
  }

  return `/auth?${params.toString()}`;
}

function decodeReturnTarget(value: string): string {
  if (
    value.startsWith('/') ||
    value.startsWith('http://') ||
    value.startsWith('https://')
  ) {
    return value;
  }

  try {
    const decoded = decodeURIComponent(value);

    return decoded === '' ? value : decoded;
  } catch {
    return value;
  }
}

function normalizeReturnTarget(value: string | null | undefined): string | null {
  if (value === null || value === undefined) {
    return null;
  }

  const trimmed = value.trim();

  return trimmed === '' ? null : decodeReturnTarget(trimmed);
}

export function resolveAuthReturnUrl(options: {
  returnTo?: string | null;
  previousUrl?: string | null;
}): string {
  return (
    normalizeReturnTarget(options.returnTo) ??
    normalizeReturnTarget(options.previousUrl) ??
    DEFAULT_AUTH_RETURN_URL
  );
}

export function redirectToUrl(url: string): void {
  window.location.assign(url);
}
