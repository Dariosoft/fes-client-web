import { postAccountJson, throwAccountError } from '../account-http';
import { ACCOUNT_PATHS } from '../constants';
import type { Address, CreateAddressRequest } from '../types';
import { isAddress } from '../validators';

function trimOptionalLabel(label: string | undefined): string | undefined {
  if (label === undefined) {
    return undefined;
  }

  const trimmed = label.trim();

  return trimmed === '' ? undefined : trimmed;
}

function buildAddressBody(request: CreateAddressRequest): Record<string, string> {
  const body: Record<string, string> = {
    street: request.street.trim(),
    number: request.number.trim(),
    locality: request.locality.trim(),
    postalCode: request.postalCode.trim(),
    province: request.province.trim(),
  };
  const label = trimOptionalLabel(request.label);

  if (label !== undefined) {
    body.label = label;
  }

  return body;
}

export async function postAddress(request: CreateAddressRequest): Promise<Address> {
  const response = await postAccountJson(ACCOUNT_PATHS.addresses, buildAddressBody(request));

  if (!response.ok) {
    await throwAccountError(response);
  }

  const payload: unknown = await response.json();

  if (!isAddress(payload)) {
    throw new Error('Address response shape is invalid');
  }

  return payload;
}
