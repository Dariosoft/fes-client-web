import { ORDERS_PATHS } from '../constants';
import { mutateOrders, readOptionalOrderDetail } from '../orders-http';
import type { OrderDetail } from '../types';

export type OrderItemsPayload = {
  items: { productId: string; quantity: number }[];
};

export async function putOrderItems(
  orderId: string,
  payload: OrderItemsPayload,
): Promise<OrderDetail | null> {
  const response = await mutateOrders('PUT', ORDERS_PATHS.items(orderId), {
    items: payload.items.map((item) => ({
      productId: item.productId,
      quantity: item.quantity,
    })),
  });

  return readOptionalOrderDetail(response);
}
