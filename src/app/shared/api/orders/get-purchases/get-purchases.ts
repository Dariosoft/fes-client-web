import { ORDERS_PATHS } from '../constants';
import { getOrdersResponse } from '../orders-http';
import type { OrderSummary } from '../types';
import { normalizeOrderSummaries } from '../validators';

export type GetPurchasesOptions = {
  signal?: AbortSignal;
};

export async function getPurchases(
  options: GetPurchasesOptions = {},
): Promise<OrderSummary[]> {
  const response = await getOrdersResponse(ORDERS_PATHS.purchases, {
    signal: options.signal,
  });
  const payload: unknown = await response.json();
  const purchases = normalizeOrderSummaries(payload);

  if (purchases === null) {
    throw new Error('Purchases response shape is invalid');
  }

  return purchases;
}
