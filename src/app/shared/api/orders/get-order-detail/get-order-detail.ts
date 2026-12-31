import { ORDERS_PATHS } from '../constants';
import { getOrdersResponse } from '../orders-http';
import type { OrderDetail } from '../types';
import { isOrderDetail } from '../validators';

export type GetOrderDetailOptions = {
  signal?: AbortSignal;
};

export async function getOrderDetail(
  orderId: string,
  options: GetOrderDetailOptions = {},
): Promise<OrderDetail> {
  const response = await getOrdersResponse(ORDERS_PATHS.purchaseDetail(orderId), {
    signal: options.signal,
  });
  const payload: unknown = await response.json();

  if (!isOrderDetail(payload)) {
    throw new Error('Order detail response shape is invalid');
  }

  return payload;
}
