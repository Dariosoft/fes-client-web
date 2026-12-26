import { useCallback, useEffect, useRef, useState } from 'react';
import { getPublicShopByAccount } from '../../../../api/account/get-public-shop-by-account/get-public-shop-by-account';
import type { PublicShop } from '../../../../api/account/types';
import { getPublication } from '../../../../api/catalog/get-publication/get-publication';
import type {
  Publication,
  PublicationDetail,
} from '../../../../api/catalog/types';
import type { CartItemSnapshot, CartShop } from '../../../../lib/cart/cart-operations';
import {
  buildProductRef,
  buildShopSlug,
} from '../../../../lib/storefront-urls/storefront-urls';
import { CART_COPY } from '../../constants';
import { useCart } from '../use-cart/use-cart';

type CartProductSource = {
  id: string;
  name: string;
  price: number;
  currency: string;
  stock: number | null;
};

type AddFromDetailInput = {
  publication: PublicationDetail;
  shop: PublicShop | null;
  quantity: number;
};

type AddFromCardInput = {
  product: Publication;
  shop: PublicShop | null;
};

export type UseAddToCartResult = {
  addFromDetail: (input: AddFromDetailInput) => Promise<boolean>;
  addFromCard: (input: AddFromCardInput) => Promise<boolean>;
  isPending: boolean;
  error: string | null;
};

function toCartShop(shop: PublicShop): CartShop {
  return {
    sellerAccountId: shop.sellerAccountId,
    shopSlug: buildShopSlug(shop),
    shopName: shop.name,
  };
}

function toItemSnapshot(product: CartProductSource): CartItemSnapshot {
  return {
    productId: product.id,
    name: product.name,
    unitPrice: product.price,
    currency: product.currency,
    stock: product.stock,
  };
}

export function useAddToCart(): UseAddToCartResult {
  const { addItem } = useCart();
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;

    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const resolveShop = useCallback(
    async (
      sellerAccountId: string,
      shop: PublicShop | null,
    ): Promise<PublicShop | null> => {
      const resolved = shop ?? (await getPublicShopByAccount({ sellerAccountId }));

      if (resolved === null) {
        return null;
      }

      return resolved.sellerAccountId === sellerAccountId ? resolved : null;
    },
    [],
  );

  const runAddition = useCallback(
    async (perform: () => Promise<boolean>): Promise<boolean> => {
      setError(null);
      setIsPending(true);

      try {
        const didAdd = await perform();

        if (!isMountedRef.current) {
          return false;
        }

        if (!didAdd) {
          setError(CART_COPY.addError);
          return false;
        }

        return true;
      } catch {
        if (isMountedRef.current) {
          setError(CART_COPY.addError);
        }
        return false;
      } finally {
        if (isMountedRef.current) {
          setIsPending(false);
        }
      }
    },
    [],
  );

  const addFromDetail = useCallback(
    async ({ publication, shop, quantity }: AddFromDetailInput): Promise<boolean> => {
      if (!Number.isInteger(quantity) || quantity < 1 || publication.stock === 0) {
        return false;
      }

      return runAddition(async () => {
        const resolvedShop = await resolveShop(
          publication.sellerAccountId,
          shop,
        );

        if (!isMountedRef.current) {
          return false;
        }

        if (resolvedShop === null) {
          return false;
        }

        addItem(toCartShop(resolvedShop), toItemSnapshot(publication), quantity);
        return true;
      });
    },
    [addItem, resolveShop, runAddition],
  );

  const addFromCard = useCallback(
    async ({ product, shop }: AddFromCardInput): Promise<boolean> => {
      if (product.stock === 0) {
        return false;
      }

      return runAddition(async () => {
        if (shop !== null) {
          addItem(toCartShop(shop), toItemSnapshot(product), 1);
          return true;
        }

        const detail = await getPublication({
          productRef: buildProductRef(product),
        });

        if (!isMountedRef.current) {
          return false;
        }

        if (detail === null) {
          return false;
        }

        const resolvedShop = await resolveShop(detail.sellerAccountId, null);

        if (!isMountedRef.current) {
          return false;
        }

        if (resolvedShop === null) {
          return false;
        }

        addItem(toCartShop(resolvedShop), toItemSnapshot(detail), 1);
        return true;
      });
    },
    [addItem, resolveShop, runAddition],
  );

  return { addFromDetail, addFromCard, isPending, error };
}
