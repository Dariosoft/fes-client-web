import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getPublicShopByAccount } from '../../../../api/account/get-public-shop-by-account/get-public-shop-by-account';
import type { PublicShop } from '../../../../api/account/types';
import { getPublication } from '../../../../api/catalog/get-publication/get-publication';
import type { Publication, PublicationDetail } from '../../../../api/catalog/types';
import { buildProductRef } from '../../../../lib/storefront-urls/storefront-urls';
import { CART_COPY } from '../../constants';
import { CartProvider } from '../../ui/CartProvider';
import { useCart } from '../use-cart/use-cart';
import { useAddToCart } from './use-add-to-cart';

vi.mock('../../../../api/catalog/get-publication/get-publication');
vi.mock('../../../../api/account/get-public-shop-by-account/get-public-shop-by-account');

const getPublicationMock = vi.mocked(getPublication);
const getPublicShopMock = vi.mocked(getPublicShopByAccount);

const shop: PublicShop = {
  sellerAccountId: 'seller-1',
  slug: 'bazar-del-sur',
  publicId: 'b7k2m9',
  name: 'Bazar del Sur',
  description: null,
  headerBackground: '#f8f6f3',
  headerBorder: '#3f3a35',
  primary: '#5b544e',
  accent: '#bd7228',
  componentBorder: '#d9d3cd',
  logo: null,
};

const product: Publication = {
  id: 'product-1',
  slug: 'product-1-slug',
  publicId: 'pub-product-1',
  name: 'Zapatillas urbanas',
  price: 45999.5,
  currency: 'ARS',
  stock: 3,
  category: null,
  images: [],
};

const publication: PublicationDetail = {
  ...product,
  description: 'Suela de goma.',
  sellerAccountId: 'seller-1',
};

function useCartWithAdd() {
  return { cart: useCart(), add: useAddToCart() };
}

function wrapper({ children }: { children: ReactNode }) {
  return (
    <MemoryRouter>
      <CartProvider currentShop={null}>{children}</CartProvider>
    </MemoryRouter>
  );
}

function renderCartHook() {
  return renderHook(() => useCartWithAdd(), { wrapper });
}

describe('useAddToCart', () => {
  beforeEach(() => {
    localStorage.clear();
    getPublicationMock.mockReset();
    getPublicShopMock.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('adds from detail using the provided shop without network', async () => {
    const { result } = renderCartHook();

    await act(async () => {
      await result.current.add.addFromDetail({
        publication,
        shop,
        quantity: 2,
      });
    });

    expect(getPublicationMock).not.toHaveBeenCalled();
    expect(getPublicShopMock).not.toHaveBeenCalled();
    expect(result.current.add.error).toBeNull();
    expect(result.current.add.isPending).toBe(false);
    expect(result.current.cart.carts).toHaveLength(1);
    expect(result.current.cart.carts[0]).toMatchObject({
      sellerAccountId: 'seller-1',
      shopSlug: 'bazar-del-sur-b7k2m9',
      shopName: 'Bazar del Sur',
    });
    expect(result.current.cart.carts[0]?.items).toEqual([
      {
        productId: 'product-1',
        name: 'Zapatillas urbanas',
        unitPrice: 45999.5,
        currency: 'ARS',
        quantity: 2,
        stock: 3,
      },
    ]);
  });

  it('adds one unit from a card using the provided shop without network', async () => {
    const { result } = renderCartHook();

    await act(async () => {
      await result.current.add.addFromCard({ product, shop });
    });

    expect(getPublicationMock).not.toHaveBeenCalled();
    expect(getPublicShopMock).not.toHaveBeenCalled();
    expect(result.current.cart.carts[0]?.items[0]?.quantity).toBe(1);
  });

  it('resolves the shop by account when adding from a global detail', async () => {
    getPublicShopMock.mockResolvedValue(shop);
    const { result } = renderCartHook();

    await act(async () => {
      await result.current.add.addFromDetail({
        publication,
        shop: null,
        quantity: 2,
      });
    });

    expect(getPublicShopMock).toHaveBeenCalledWith({ sellerAccountId: 'seller-1' });
    expect(getPublicationMock).not.toHaveBeenCalled();
    expect(result.current.cart.carts[0]?.items[0]?.quantity).toBe(2);
  });

  it('resolves publication and shop when adding from a global card', async () => {
    getPublicationMock.mockResolvedValue(publication);
    getPublicShopMock.mockResolvedValue(shop);
    const { result } = renderCartHook();

    await act(async () => {
      await result.current.add.addFromCard({ product, shop: null });
    });

    expect(getPublicationMock).toHaveBeenCalledWith({
      productRef: buildProductRef(product),
    });
    expect(getPublicShopMock).toHaveBeenCalledWith({ sellerAccountId: 'seller-1' });
    expect(result.current.add.error).toBeNull();
    expect(result.current.cart.carts[0]?.items).toEqual([
      {
        productId: 'product-1',
        name: 'Zapatillas urbanas',
        unitPrice: 45999.5,
        currency: 'ARS',
        quantity: 1,
        stock: 3,
      },
    ]);
  });

  it('caps the resulting quantity to the configured stock', async () => {
    const { result } = renderCartHook();

    await act(async () => {
      await result.current.add.addFromDetail({
        publication,
        shop,
        quantity: 10,
      });
    });

    expect(result.current.cart.carts[0]?.items[0]?.quantity).toBe(3);
  });

  it('increments an existing line instead of duplicating it', async () => {
    const { result } = renderCartHook();

    await act(async () => {
      await result.current.add.addFromDetail({
        publication,
        shop,
        quantity: 1,
      });
      await result.current.add.addFromDetail({
        publication,
        shop,
        quantity: 1,
      });
    });

    expect(result.current.cart.carts[0]?.items).toHaveLength(1);
    expect(result.current.cart.carts[0]?.items[0]?.quantity).toBe(2);
  });

  it('blocks zero stock and invalid quantities without touching the cart', async () => {
    const { result } = renderCartHook();

    await act(async () => {
      await result.current.add.addFromDetail({
        publication: { ...publication, stock: 0 },
        shop: null,
        quantity: 1,
      });
      await result.current.add.addFromDetail({
        publication,
        shop: null,
        quantity: 0,
      });
      await result.current.add.addFromDetail({
        publication,
        shop: null,
        quantity: 1.5,
      });
      await result.current.add.addFromCard({
        product: { ...product, stock: 0 },
        shop: null,
      });
    });

    expect(getPublicShopMock).not.toHaveBeenCalled();
    expect(getPublicationMock).not.toHaveBeenCalled();
    expect(result.current.cart.carts).toEqual([]);
  });

  it('reports an error without mutating when the global detail shop is missing or fails', async () => {
    getPublicShopMock.mockResolvedValueOnce(null);
    const { result } = renderCartHook();

    await act(async () => {
      await result.current.add.addFromDetail({
        publication,
        shop: null,
        quantity: 1,
      });
    });

    expect(result.current.add.error).toBe(CART_COPY.addError);
    expect(result.current.cart.carts).toEqual([]);

    getPublicShopMock.mockRejectedValueOnce(new Error('network down'));
    await act(async () => {
      await result.current.add.addFromDetail({
        publication,
        shop: null,
        quantity: 1,
      });
    });

    expect(result.current.add.error).toBe(CART_COPY.addError);
    expect(result.current.cart.carts).toEqual([]);
  });

  it('rejects a resolved shop whose seller does not match the publication', async () => {
    getPublicShopMock.mockResolvedValue({ ...shop, sellerAccountId: 'seller-2' });
    const { result } = renderCartHook();

    await act(async () => {
      await result.current.add.addFromDetail({
        publication,
        shop: null,
        quantity: 1,
      });
    });

    expect(result.current.add.error).toBe(CART_COPY.addError);
    expect(result.current.cart.carts).toEqual([]);
  });

  it('reports an error without mutating when the global card publication fails or is missing', async () => {
    getPublicationMock.mockResolvedValueOnce(null);
    const { result } = renderCartHook();

    await act(async () => {
      await result.current.add.addFromCard({ product, shop: null });
    });

    expect(result.current.add.error).toBe(CART_COPY.addError);
    expect(getPublicShopMock).not.toHaveBeenCalled();
    expect(result.current.cart.carts).toEqual([]);

    getPublicationMock.mockRejectedValueOnce(new Error('network down'));
    await act(async () => {
      await result.current.add.addFromCard({ product, shop: null });
    });

    expect(result.current.add.error).toBe(CART_COPY.addError);
    expect(result.current.cart.carts).toEqual([]);
  });

  it('reports an error without mutating when the global card shop fails or mismatches', async () => {
    getPublicationMock.mockResolvedValue(publication);
    getPublicShopMock.mockResolvedValueOnce(null);
    const { result } = renderCartHook();

    await act(async () => {
      await result.current.add.addFromCard({ product, shop: null });
    });

    expect(result.current.add.error).toBe(CART_COPY.addError);
    expect(result.current.cart.carts).toEqual([]);

    getPublicShopMock.mockResolvedValueOnce({ ...shop, sellerAccountId: 'seller-2' });
    await act(async () => {
      await result.current.add.addFromCard({ product, shop: null });
    });

    expect(result.current.add.error).toBe(CART_COPY.addError);
    expect(result.current.cart.carts).toEqual([]);
  });

  it('exposes isPending while resolving a shop and clears it afterwards', async () => {
    let resolveShop: (value: PublicShop | null) => void = () => undefined;
    getPublicShopMock.mockReturnValue(
      new Promise<PublicShop | null>((resolve) => {
        resolveShop = resolve;
      }),
    );
    const { result } = renderCartHook();

    let pending: Promise<boolean> = Promise.resolve(false);
    act(() => {
      pending = result.current.add.addFromDetail({
        publication,
        shop: null,
        quantity: 1,
      });
    });

    expect(result.current.add.isPending).toBe(true);

    resolveShop(shop);
    await act(async () => {
      await pending;
    });

    expect(result.current.add.isPending).toBe(false);
    expect(result.current.cart.carts).toHaveLength(1);
  });

  it('ignores the operation result when unmounted before resolution', async () => {
    let resolveShop: (value: PublicShop | null) => void = () => undefined;
    getPublicShopMock.mockReturnValue(
      new Promise<PublicShop | null>((resolve) => {
        resolveShop = resolve;
      }),
    );
    const { result, unmount } = renderCartHook();
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    let pending: Promise<boolean> = Promise.resolve(false);
    act(() => {
      pending = result.current.add.addFromDetail({
        publication,
        shop: null,
        quantity: 1,
      });
    });
    unmount();
    resolveShop(shop);

    await act(async () => {
      await pending;
    });

    expect(result.current.cart.carts).toEqual([]);
    expect(consoleError).not.toHaveBeenCalled();
  });
});
