import { useCallback, useEffect, useState } from 'react';
import { getOrderDetail } from '../../../../shared/api/orders/get-order-detail/get-order-detail';
import type { OrderDetail } from '../../../../shared/api/orders/types';
import { getOrderErrorMessage } from '../../../../shared/lib/order-error-messages/order-error-messages';

export type OrderDetailStatus = 'loading' | 'error' | 'ready';

export type UseOrderDetailResult = {
  detail: OrderDetail | null;
  status: OrderDetailStatus;
  errorMessage: string;
  retry: () => void;
  applyDetail: (detail: OrderDetail) => void;
  refreshDetail: () => Promise<OrderDetail>;
};

export function useOrderDetail(orderId: string): UseOrderDetailResult {
  const [detail, setDetail] = useState<OrderDetail | null>(null);
  const [status, setStatus] = useState<OrderDetailStatus>('loading');
  const [errorMessage, setErrorMessage] = useState('');
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadDetail() {
      setStatus('loading');
      setErrorMessage('');

      try {
        const loaded = await getOrderDetail(orderId, { signal: controller.signal });

        if (controller.signal.aborted) {
          return;
        }

        setDetail(loaded);
        setStatus('ready');
      } catch (error) {
        if (controller.signal.aborted) {
          return;
        }

        setDetail(null);
        setErrorMessage(getOrderErrorMessage(error));
        setStatus('error');
      }
    }

    void loadDetail();

    return () => {
      controller.abort();
    };
  }, [orderId, loadAttempt]);

  const retry = useCallback(() => {
    setLoadAttempt((current) => current + 1);
  }, []);

  const applyDetail = useCallback((updated: OrderDetail) => {
    setDetail(updated);
    setStatus('ready');
    setErrorMessage('');
  }, []);

  const refreshDetail = useCallback(async (): Promise<OrderDetail> => {
    const updated = await getOrderDetail(orderId);

    setDetail(updated);
    setStatus('ready');
    setErrorMessage('');

    return updated;
  }, [orderId]);

  return { detail, status, errorMessage, retry, applyDetail, refreshDetail };
}
