import { getApiBaseUrl } from '../../config/api-base-url';
import {
  CSRF_HEADER_NAME,
  getCsrfToken,
} from '../../lib/csrf-token/csrf-token';
import {
  ACCOUNT_ERROR_CODES,
  ACCOUNT_PARAMS,
  type AccountErrorCode,
} from './constants';

const KNOWN_ERROR_CODES: ReadonlySet<string> = new Set(Object.values(ACCOUNT_ERROR_CODES));

export class AccountApiError extends Error {
  readonly status: number;
  readonly code: AccountErrorCode | null;
  readonly backendMessage: string | null;

  constructor(
    status: number,
    code: AccountErrorCode | null,
    backendMessage: string | null = null,
  ) {
    super(
      code === null
        ? `Account request failed with status ${String(status)}`
        : `Account request failed with status ${String(status)} (${code})`,
    );
    this.name = 'AccountApiError';
    this.status = status;
    this.code = code;
    this.backendMessage = backendMessage;
  }
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function hasAccountErrorCode(
  error: unknown,
  code: AccountErrorCode,
): boolean {
  return error instanceof AccountApiError && error.code === code;
}

function toAccountErrorCode(value: unknown): AccountErrorCode | null {
  if (typeof value === 'string' && KNOWN_ERROR_CODES.has(value)) {
    return value as AccountErrorCode;
  }

  if (isRecord(value)) {
    return toAccountErrorCode(value.code);
  }

  return null;
}

function extractErrorCode(payload: unknown): AccountErrorCode | null {
  if (!isRecord(payload)) {
    return null;
  }

  return (
    toAccountErrorCode(payload.code) ??
    toAccountErrorCode(payload.error) ??
    toAccountErrorCode(payload.errorCode)
  );
}

export async function postAccountJson(path: string, body: unknown): Promise<Response> {
  const csrfToken = await getCsrfToken();

  return fetch(`${getApiBaseUrl()}${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      [CSRF_HEADER_NAME]: csrfToken,
    },
    credentials: 'include',
    body: JSON.stringify(body),
  });
}

function extractBackendMessage(payload: unknown): string | null {
  if (!isRecord(payload)) {
    return null;
  }

  const message = payload.message;
  if (typeof message !== 'string') {
    return null;
  }

  const trimmed = message.trim();
  return trimmed === '' ? null : trimmed;
}

export async function throwAccountError(response: Response): Promise<never> {
  let code: AccountErrorCode | null = null;
  let backendMessage: string | null = null;

  try {
    const payload: unknown = await response.json();
    code = extractErrorCode(payload);
    backendMessage = extractBackendMessage(payload);
  } catch (error) {
    if (!(error instanceof SyntaxError)) {
      throw error;
    }
  }

  throw new AccountApiError(response.status, code, backendMessage);
}

export async function readAccountSuccessBody(
  response: Response,
): Promise<Record<string, unknown>> {
  const text = await response.text();

  if (text.trim() === '') {
    return {};
  }

  let payload: unknown;

  try {
    payload = JSON.parse(text) as unknown;
  } catch (error) {
    if (!(error instanceof SyntaxError)) {
      throw error;
    }

    throw new Error('Account response shape is invalid', { cause: error });
  }

  if (!isRecord(payload)) {
    throw new Error('Account response shape is invalid');
  }

  return payload;
}

export function readOptionalReturnTo(payload: Record<string, unknown>): string | null {
  const value = payload[ACCOUNT_PARAMS.returnTo];

  if (value === undefined || value === null) {
    return null;
  }

  if (typeof value !== 'string') {
    throw new Error('Account response shape is invalid');
  }

  return value === '' ? null : value;
}
