import type { Address, CreateAddressRequest } from '../../../../shared/api/account/types';
import type { OrderAddressSnapshot } from '../../../../shared/api/orders/types';

export type NewAddressValues = {
  label: string;
  street: string;
  number: string;
  locality: string;
  postalCode: string;
  province: string;
};

export type NewAddressField = keyof NewAddressValues;
export type NewAddressErrors = Partial<Record<NewAddressField, string>>;

export type CheckoutAddressSelection =
  | { mode: 'saved'; address: Address | null }
  | { mode: 'new'; values: NewAddressValues };

export type CheckoutAddressValidation =
  | {
      valid: true;
      error: null;
      fieldErrors: NewAddressErrors;
      address: OrderAddressSnapshot;
      createAddress: CreateAddressRequest | null;
    }
  | {
      valid: false;
      error: string;
      fieldErrors: NewAddressErrors;
      address: null;
      createAddress: null;
    };

const REQUIRED_FIELD_MESSAGES: Record<
  Exclude<NewAddressField, 'label'>,
  string
> = {
  street: 'Ingresá la calle.',
  number: 'Ingresá el número.',
  locality: 'Ingresá la localidad.',
  postalCode: 'Ingresá el código postal.',
  province: 'Ingresá la provincia.',
};

export const EMPTY_NEW_ADDRESS: NewAddressValues = {
  label: '',
  street: '',
  number: '',
  locality: '',
  postalCode: '',
  province: '',
};

function trimmed(value: string): string {
  return value.trim();
}

function trimLabel(label: string): string | undefined {
  const value = trimmed(label);

  return value === '' ? undefined : value;
}

export function validateNewAddress(values: NewAddressValues): {
  errors: NewAddressErrors;
  request: CreateAddressRequest | null;
} {
  const errors: NewAddressErrors = {};

  for (const field of Object.keys(REQUIRED_FIELD_MESSAGES) as Array<
    Exclude<NewAddressField, 'label'>
  >) {
    if (trimmed(values[field]) === '') {
      errors[field] = REQUIRED_FIELD_MESSAGES[field];
    }
  }

  if (Object.keys(errors).length > 0) {
    return { errors, request: null };
  }

  const label = trimLabel(values.label);
  const request: CreateAddressRequest = {
    ...(label !== undefined ? { label } : {}),
    street: trimmed(values.street),
    number: trimmed(values.number),
    locality: trimmed(values.locality),
    postalCode: trimmed(values.postalCode),
    province: trimmed(values.province),
  };

  return { errors, request };
}

export function toAddressSnapshot(address: Address): OrderAddressSnapshot {
  const label = address.label === null ? undefined : trimLabel(address.label);

  return {
    ...(label !== undefined ? { label } : {}),
    street: trimmed(address.street),
    number: trimmed(address.number),
    locality: trimmed(address.locality),
    postalCode: trimmed(address.postalCode),
    province: trimmed(address.province),
  };
}

function requestToSnapshot(request: CreateAddressRequest): OrderAddressSnapshot {
  return {
    ...(request.label !== undefined ? { label: request.label } : {}),
    street: request.street,
    number: request.number,
    locality: request.locality,
    postalCode: request.postalCode,
    province: request.province,
  };
}

export function validateCheckoutAddress(
  selection: CheckoutAddressSelection,
): CheckoutAddressValidation {
  if (selection.mode === 'saved') {
    if (selection.address === null) {
      return {
        valid: false,
        error: 'Seleccioná una dirección de entrega.',
        fieldErrors: {},
        address: null,
        createAddress: null,
      };
    }

    return {
      valid: true,
      error: null,
      fieldErrors: {},
      address: toAddressSnapshot(selection.address),
      createAddress: null,
    };
  }

  const { errors, request } = validateNewAddress(selection.values);

  if (request === null) {
    return {
      valid: false,
      error: 'Completá los campos obligatorios de la dirección.',
      fieldErrors: errors,
      address: null,
      createAddress: null,
    };
  }

  return {
    valid: true,
    error: null,
    fieldErrors: {},
    address: requestToSnapshot(request),
    createAddress: request,
  };
}
