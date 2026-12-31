import type {
  CreateOrderRequest,
  OrderAddressSnapshot,
} from '../../../../shared/api/orders/types';

export type BuildOrderRequestInput = {
  tenantId: string;
  items: { productId: string; quantity: number }[];
  deliveryAddress: OrderAddressSnapshot;
  deliveryNotes?: string;
};

function normalizeAddress(address: OrderAddressSnapshot): OrderAddressSnapshot {
  const label = address.label?.trim();

  return {
    ...(label !== undefined && label !== '' ? { label } : {}),
    street: address.street.trim(),
    number: address.number.trim(),
    locality: address.locality.trim(),
    postalCode: address.postalCode.trim(),
    province: address.province.trim(),
  };
}

export function buildOrderRequest(input: BuildOrderRequestInput): CreateOrderRequest {
  const notes = input.deliveryNotes?.trim();
  const request: CreateOrderRequest = {
    tenantId: input.tenantId,
    items: input.items.map((item) => ({
      productId: item.productId,
      quantity: item.quantity,
    })),
    deliveryAddress: normalizeAddress(input.deliveryAddress),
  };

  if (notes !== undefined && notes !== '') {
    request.deliveryNotes = notes;
  }

  return request;
}
