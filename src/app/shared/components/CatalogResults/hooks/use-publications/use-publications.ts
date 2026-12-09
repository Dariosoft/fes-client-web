import { useEffect, useState } from 'react';
import { getPublications } from '../../../../api/catalog/get-publications/get-publications';
import type { PublicationsResponse } from '../../../../api/catalog/types';

export type PublicationsState =
  | { status: 'loading'; data: null; error: null }
  | { status: 'success'; data: PublicationsResponse; error: null }
  | { status: 'error'; data: null; error: Error };

export type UsePublicationsInput = {
  sellerAccountId?: string;
  name: string;
  page: number;
  size: number;
};

type SettledRequest =
  | { key: string; status: 'success'; data: PublicationsResponse }
  | { key: string; status: 'error'; error: Error };

const LOADING_STATE: PublicationsState = { status: 'loading', data: null, error: null };

function createRequestKey(
  sellerAccountId: string,
  name: string,
  page: number,
  size: number,
  attempt: number,
): string {
  return `${sellerAccountId}\u0000${name}\u0000${String(page)}\u0000${String(size)}\u0000${String(attempt)}`;
}

function toError(value: unknown): Error {
  return value instanceof Error ? value : new Error(String(value));
}

export function usePublications({
  sellerAccountId,
  name,
  page,
  size,
}: UsePublicationsInput): { state: PublicationsState; retry: () => void } {
  const [attempt, setAttempt] = useState(0);
  const [settled, setSettled] = useState<SettledRequest | null>(null);
  const shopScope = sellerAccountId ?? '';
  const requestKey = createRequestKey(shopScope, name, page, size, attempt);

  useEffect(() => {
    const controller = new AbortController();
    const effectKey = createRequestKey(shopScope, name, page, size, attempt);

    getPublications({ sellerAccountId, name, page, size, signal: controller.signal }).then(
      (data) => {
        if (controller.signal.aborted) {
          return;
        }

        setSettled({ key: effectKey, status: 'success', data });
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
  }, [sellerAccountId, shopScope, name, page, size, attempt]);

  const state: PublicationsState =
    settled?.key === requestKey
      ? settled.status === 'success'
        ? { status: 'success', data: settled.data, error: null }
        : { status: 'error', data: null, error: settled.error }
      : LOADING_STATE;

  function retry() {
    setAttempt((current) => current + 1);
  }

  return { state, retry };
}
