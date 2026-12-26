import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getPublicShopBySlug } from '../../../../shared/api/account/get-public-shop-by-slug/get-public-shop-by-slug';
import type { PublicShop } from '../../../../shared/api/account/types';
import { clearPreloadedShop, preloadShopTheme } from '../../../../shared/lib/shop-theme/preload-shop-theme';
import { useShop } from './use-shop';

vi.mock('../../../../shared/api/account/get-public-shop-by-slug/get-public-shop-by-slug');

const getPublicShopMock = vi.mocked(getPublicShopBySlug);

const shop: PublicShop = {
  sellerAccountId: 'seller-1',
  slug: 'bazar-del-sur',
  publicId: 'b7k2m9',
  name: 'Bazar del Sur',
  description: 'Artículos para el hogar.',
  headerBackground: '#f8f6f3',
  background: '#3f3a35',
  primary: '#5b544e',
  highlight: '#bd7228',
  card: '#d9d3cd',
  logo: null,
};

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((promiseResolve, promiseReject) => {
    resolve = promiseResolve;
    reject = promiseReject;
  });

  return { promise, resolve, reject };
}

describe('useShop', () => {
  beforeEach(() => {
    getPublicShopMock.mockReset();
    clearPreloadedShop();
  });

  afterEach(() => {
    clearPreloadedShop();
  });

  it('starts loading and resolves the shop', async () => {
    getPublicShopMock.mockResolvedValue(shop);

    const { result } = renderHook(() => useShop('seller-1'));

    expect(result.current.state.status).toBe('loading');

    await waitFor(() => expect(result.current.state.status).toBe('success'));
    expect(result.current.state.shop).toEqual(shop);
    expect(getPublicShopMock).toHaveBeenCalledWith({
      shopSlug: 'seller-1',
      signal: expect.any(AbortSignal) as AbortSignal,
    });
  });

  it('uses a preloaded shop synchronously without fetching again', async () => {
    getPublicShopMock.mockResolvedValue(shop);
    await preloadShopTheme('/shop/seller-1');
    getPublicShopMock.mockClear();

    const { result } = renderHook(() => useShop('seller-1'));

    expect(result.current.state.status).toBe('success');
    expect(result.current.state.shop).toEqual(shop);
    expect(getPublicShopMock).not.toHaveBeenCalled();
  });

  it('keeps the description in the shop state', async () => {
    getPublicShopMock.mockResolvedValue(shop);

    const { result } = renderHook(() => useShop('seller-1'));

    await waitFor(() => expect(result.current.state.status).toBe('success'));
    expect(result.current.state.shop?.description).toBe('Artículos para el hogar.');
  });

  it('reports not-found when the shop does not exist', async () => {
    getPublicShopMock.mockResolvedValue(null);

    const { result } = renderHook(() => useShop('seller-1'));

    await waitFor(() => expect(result.current.state.status).toBe('not-found'));
    expect(result.current.state.shop).toBeNull();
  });

  it('reports an error without losing the route', async () => {
    getPublicShopMock.mockRejectedValue(new Error('network down'));

    const { result } = renderHook(() => useShop('seller-1'));

    await waitFor(() => expect(result.current.state.status).toBe('error'));
    expect(result.current.state.status === 'error' ? result.current.state.error.message : '').toBe(
      'network down',
    );
  });

  it('retries the request and recovers', async () => {
    getPublicShopMock.mockRejectedValueOnce(new Error('network down')).mockResolvedValueOnce(shop);

    const { result } = renderHook(() => useShop('seller-1'));
    await waitFor(() => expect(result.current.state.status).toBe('error'));

    act(() => {
      result.current.retry();
    });

    expect(result.current.state.status).toBe('loading');
    await waitFor(() => expect(result.current.state.status).toBe('success'));
    expect(getPublicShopMock).toHaveBeenCalledTimes(2);
  });

  it.each([
    undefined,
    '',
    '8f1c2b7a-3d4e-5f60-7a8b-9c0d1e2f3a4b',
    '8F1C2B7A-3D4E-5F60-7A8B-9C0D1E2F3A4B',
  ])('reports not-found without fetching for %j', (id) => {
    const { result } = renderHook(() => useShop(id));

    expect(result.current.state.status).toBe('not-found');
    expect(getPublicShopMock).not.toHaveBeenCalled();
  });

  it('aborts the previous request when the seller changes', () => {
    getPublicShopMock.mockImplementation(() => new Promise(() => undefined));

    const { rerender } = renderHook(({ id }) => useShop(id), {
      initialProps: { id: 'seller-1' },
    });
    const firstSignal = getPublicShopMock.mock.calls[0]?.[0].signal;

    rerender({ id: 'seller-2' });

    expect(firstSignal?.aborted).toBe(true);
    expect(getPublicShopMock).toHaveBeenCalledTimes(2);
  });

  it('aborts on unmount', () => {
    getPublicShopMock.mockImplementation(() => new Promise(() => undefined));

    const { unmount } = renderHook(() => useShop('seller-1'));
    const signal = getPublicShopMock.mock.calls[0]?.[0].signal;

    unmount();

    expect(signal?.aborted).toBe(true);
  });

  it('ignores a stale response after the seller changes', async () => {
    const firstRequest = deferred<PublicShop | null>();
    const secondRequest = deferred<PublicShop | null>();
    getPublicShopMock
      .mockReturnValueOnce(firstRequest.promise)
      .mockReturnValueOnce(secondRequest.promise);

    const { result, rerender } = renderHook(({ id }) => useShop(id), {
      initialProps: { id: 'seller-1' },
    });

    rerender({ id: 'seller-2' });
    secondRequest.resolve({ ...shop, name: 'Segunda tienda', description: null });
    await act(async () => {
      await Promise.resolve();
    });
    await waitFor(() => expect(result.current.state.shop?.name).toBe('Segunda tienda'));

    firstRequest.resolve({ ...shop, name: 'Primera tienda', description: null });
    await act(async () => {
      await Promise.resolve();
    });

    expect(result.current.state.shop?.name).toBe('Segunda tienda');
  });

  it('does not turn an abort into an error', async () => {
    getPublicShopMock.mockImplementation(
      ({ signal }) =>
        new Promise((_resolve, reject) => {
          signal?.addEventListener('abort', () => {
            reject(new DOMException('The operation was aborted.', 'AbortError'));
          });
        }),
    );

    const { result, rerender } = renderHook(({ id }) => useShop(id), {
      initialProps: { id: 'seller-1' },
    });

    rerender({ id: 'seller-2' });

    await act(async () => {
      await Promise.resolve();
    });

    expect(result.current.state.status).toBe('loading');
  });
});
