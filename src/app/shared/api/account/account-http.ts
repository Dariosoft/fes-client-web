import { getApiBaseUrl } from '../../config/api-base-url';
import { ACCOUNT_ERROR_CODES, ACCOUNT_PARAMS, type AccountErrorCode } from './constants';

const KNOWN_ERROR_CODES: ReadonlySet<string> = new Set(Object.values(ACCOUNT_ERROR_CODES));

export class AccountApiError extends Error {
  readonly status: number;
  readonly code: AccountErrorCode | null;

  constructor(status: number, code: AccountErrorCode | null) {
    super(
      code === null
        ? `Account request failed with status ${String(status)}`
        : `Account request failed with status ${String(status)} (${code})`,
    );
    this.name = 'AccountApiError';
    this.status = status;
    this.code = code;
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
  return fetch(`${getApiBaseUrl()}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(body),
  });
}

export async function throwAccountError(response: Response): Promise<never> {
  let code: AccountErrorCode | null = null;

  try {
    const payload: unknown = await response.json();
    code = extractErrorCode(payload);
  } catch (error) {
    if (!(error instanceof SyntaxError)) {
      throw error;
    }
  }

  throw new AccountApiError(response.status, code);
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
