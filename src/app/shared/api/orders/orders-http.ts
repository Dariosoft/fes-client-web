import { getApiBaseUrl } from '../../config/api-base-url';
import {
  CSRF_HEADER_NAME,
  getCsrfToken,
} from '../../lib/csrf-token/csrf-token';
import { isOrderDetail, isRecord } from './validators';
import type { OrderDetail } from './types';

export class OrdersApiError extends Error {
  readonly status: number;
  readonly code: string | null;
  readonly backendMessage: string | null;

  constructor(status: number, code: string | null, backendMessage: string | null = null) {
    super(
      code === null
        ? `Orders request failed with status ${String(status)}`
        : `Orders request failed with status ${String(status)} (${code})`,
    );
    this.name = 'OrdersApiError';
    this.status = status;
    this.code = code;
    this.backendMessage = backendMessage;
  }
}

function toErrorCode(value: unknown): string | null {
  if (typeof value === 'string' && value !== '') {
    return value;
  }

  if (isRecord(value)) {
    return toErrorCode(value.code);
  }

  return null;
}

function extractErrorCode(payload: unknown): string | null {
  if (!isRecord(payload)) {
    return null;
  }

  return (
    toErrorCode(payload.code) ??
    toErrorCode(payload.error) ??
    toErrorCode(payload.errorCode)
  );
}

function extractBackendMessage(payload: unknown): string | null {
  if (!isRecord(payload) || typeof payload.message !== 'string') {
    return null;
  }

  const trimmed = payload.message.trim();

  return trimmed === '' ? null : trimmed;
}

export async function throwOrdersError(response: Response): Promise<never> {
  let code: string | null = null;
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

  throw new OrdersApiError(response.status, code, backendMessage);
}

export async function getOrdersResponse(
  path: string,
  options: { signal?: AbortSignal } = {},
): Promise<Response> {
  const response = await fetch(`${getApiBaseUrl()}${path}`, {
    headers: { Accept: 'application/json' },
    credentials: 'include',
    signal: options.signal,
  });

  if (!response.ok) {
    await throwOrdersError(response);
  }

  return response;
}

export async function mutateOrders(
  method: 'POST' | 'PUT',
  path: string,
  body?: unknown,
): Promise<Response> {
  const csrfToken = await getCsrfToken();
  const headers: Record<string, string> = {
    Accept: 'application/json',
    [CSRF_HEADER_NAME]: csrfToken,
  };

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(`${getApiBaseUrl()}${path}`, {
    method,
    headers,
    credentials: 'include',
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  if (!response.ok) {
    await throwOrdersError(response);
  }

  return response;
}

export async function readOptionalOrderDetail(
  response: Response,
): Promise<OrderDetail | null> {
  const payload = await readOptionalOrdersJson(response);

  if (payload === null) {
    return null;
  }

  if (!isOrderDetail(payload)) {
    throw new Error('Order detail response shape is invalid');
  }

  return payload;
}

export async function readOptionalOrdersJson(response: Response): Promise<unknown> {
  const text = await response.text();

  if (text.trim() === '') {
    return null;
  }

  try {
    return JSON.parse(text) as unknown;
  } catch (error) {
    if (!(error instanceof SyntaxError)) {
      throw error;
    }

    throw new Error('Orders response shape is invalid', { cause: error });
  }
}
