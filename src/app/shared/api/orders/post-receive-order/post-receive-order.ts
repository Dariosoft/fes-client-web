import { ORDERS_PATHS } from '../constants';
import { mutateOrders, readOptionalOrderDetail } from '../orders-http';
import type { OrderDetail } from '../types';

export async function postReceiveOrder(orderId: string): Promise<OrderDetail | null> {
  const response = await mutateOrders('POST', ORDERS_PATHS.receive(orderId));

  return readOptionalOrderDetail(response);
}
