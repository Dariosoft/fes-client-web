import { useEffect, useState } from 'react';
import { getPublicShop } from '../../../../shared/api/account/get-public-shop/get-public-shop';
import type { PublicShop } from '../../../../shared/api/account/types';

export type ShopState =
  | { status: 'loading'; shop: null }
  | { status: 'not-found'; shop: null }
  | { status: 'error'; shop: null; error: Error }
  | { status: 'success'; shop: PublicShop };

type SettledShop =
  | { key: string; status: 'not-found' }
  | { key: string; status: 'error'; error: Error }
  | { key: string; status: 'success'; shop: PublicShop };

const LOADING_STATE: ShopState = { status: 'loading', shop: null };
const NOT_FOUND_STATE: ShopState = { status: 'not-found', shop: null };

function createRequestKey(sellerAccountId: string, attempt: number): string {
  return `${sellerAccountId}\u0000${String(attempt)}`;
}

function toError(value: unknown): Error {
  return value instanceof Error ? value : new Error(String(value));
}

export function useShop(sellerAccountId: string | undefined): {
  state: ShopState;
  retry: () => void;
} {
  const [attempt, setAttempt] = useState(0);
  const [settled, setSettled] = useState<SettledShop | null>(null);
  const hasId = sellerAccountId !== undefined && sellerAccountId !== '';
  const requestKey = createRequestKey(sellerAccountId ?? '', attempt);

  useEffect(() => {
    if (sellerAccountId === undefined || sellerAccountId === '') {
      return;
    }

    const controller = new AbortController();
    const effectKey = createRequestKey(sellerAccountId, attempt);

    getPublicShop({ sellerAccountId, signal: controller.signal }).then(
      (shop) => {
        if (controller.signal.aborted) {
          return;
        }

        setSettled(
          shop === null
            ? { key: effectKey, status: 'not-found' }
            : { key: effectKey, status: 'success', shop },
        );
      },
      (error: unknown) => {
        if (controller.signal.aborted) {
          return;
        }

        setSettled({ key: effectKey, status: 'error', error: toError(error) });
      },
    );

    return () => {
      controller.abort();
    };
  }, [sellerAccountId, attempt]);

  function retry() {
    setAttempt((current) => current + 1);
  }

  if (!hasId) {
    return { state: NOT_FOUND_STATE, retry };
  }

  const current = settled?.key === requestKey ? settled : null;

  if (current === null) {
    return { state: LOADING_STATE, retry };
  }

  if (current.status === 'not-found') {
    return { state: NOT_FOUND_STATE, retry };
  }

  if (current.status === 'error') {
    return { state: { status: 'error', shop: null, error: current.error }, retry };
  }

  return { state: { status: 'success', shop: current.shop }, retry };
}
