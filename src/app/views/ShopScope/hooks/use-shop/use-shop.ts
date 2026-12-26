import { useEffect, useRef, useState } from 'react';
import { getPublicShopBySlug } from '../../../../shared/api/account/get-public-shop-by-slug/get-public-shop-by-slug';
import type { PublicShop } from '../../../../shared/api/account/types';
import type { ShopState } from '../../../../shared/config/shop-chrome';
import {
  clearPreloadedShop,
  peekPreloadedShopForSlug,
} from '../../../../shared/lib/shop-theme/preload-shop-theme';
import { isUuidIdentifier } from '../../../../shared/lib/storefront-urls/storefront-urls';

type SettledShop =
  | { key: string; status: 'not-found' }
  | { key: string; status: 'error'; error: Error }
  | { key: string; status: 'success'; shop: PublicShop };

const LOADING_STATE: ShopState = { status: 'loading', shop: null };
const NOT_FOUND_STATE: ShopState = { status: 'not-found', shop: null };

function isValidShopSlug(shopSlug: string | undefined): shopSlug is string {
  return shopSlug !== undefined && shopSlug !== '' && !isUuidIdentifier(shopSlug);
}

function createRequestKey(shopSlug: string, attempt: number): string {
  return `${shopSlug}\u0000${String(attempt)}`;
}

function toError(value: unknown): Error {
  return value instanceof Error ? value : new Error(String(value));
}

export function useShop(shopSlug: string | undefined): {
  state: ShopState;
  retry: () => void;
} {
  const [attempt, setAttempt] = useState(0);
  const hasShopSlug = isValidShopSlug(shopSlug);
  const requestKey = createRequestKey(shopSlug ?? '', attempt);
  const [settled, setSettled] = useState<SettledShop | null>(() => {
    if (!hasShopSlug) {
      return null;
    }

    const preloaded = peekPreloadedShopForSlug(shopSlug);

    if (!preloaded.hit) {
      return null;
    }

    return preloaded.shop === null
      ? { key: requestKey, status: 'not-found' }
      : { key: requestKey, status: 'success', shop: preloaded.shop };
  });
  const seededFromPreloadRef = useRef<string | null>(
    settled?.key === requestKey ? requestKey : null,
  );

  useEffect(() => {
    if (!isValidShopSlug(shopSlug)) {
      return;
    }

    const effectKey = createRequestKey(shopSlug, attempt);

    if (seededFromPreloadRef.current === effectKey) {
      clearPreloadedShop();
      return;
    }

    const controller = new AbortController();

    getPublicShopBySlug({ shopSlug, signal: controller.signal }).then(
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
  }, [shopSlug, attempt]);

  function retry() {
    setAttempt((current) => current + 1);
  }

  if (!hasShopSlug) {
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
