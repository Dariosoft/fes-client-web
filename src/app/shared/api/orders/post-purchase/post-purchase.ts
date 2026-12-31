import { ORDERS_PATHS } from '../constants';
import { mutateOrders } from '../orders-http';
import type { CreateOrderRequest, OrderAddressSnapshot } from '../types';
import { isCreateOrderResponse } from '../validators';
import { readOptionalOrdersJson } from '../orders-http';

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

function buildPurchaseBody(request: CreateOrderRequest): Record<string, unknown> {
  const notes = request.deliveryNotes?.trim();
  const body: Record<string, unknown> = {
    tenantId: request.tenantId,
    items: request.items.map((item) => ({
      productId: item.productId,
      quantity: item.quantity,
    })),
    deliveryAddress: normalizeAddress(request.deliveryAddress),
  };

  if (notes !== undefined && notes !== '') {
    body.deliveryNotes = notes;
  }

  return body;
}

export async function postPurchase(request: CreateOrderRequest): Promise<string> {
  const response = await mutateOrders('POST', ORDERS_PATHS.purchases, buildPurchaseBody(request));
  const payload = await readOptionalOrdersJson(response);

  if (!isCreateOrderResponse(payload)) {
    throw new Error('Create order response shape is invalid');
  }

  return payload.id;
}
