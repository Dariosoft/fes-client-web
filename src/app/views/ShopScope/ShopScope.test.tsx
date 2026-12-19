import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useMemo, useState } from 'react';
import {
  Link,
  MemoryRouter,
  Outlet,
  Route,
  Routes,
  useLocation,
  useOutletContext,
} from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getPublicShopBySlug } from '../../shared/api/account/get-public-shop-by-slug/get-public-shop-by-slug';
import type { PublicShop } from '../../shared/api/account/types';
import type {
  LayoutOutletContext,
  ShopChrome,
  ShopOutletContext,
} from '../../shared/config/shop-chrome';
import { ShopScope } from './ShopScope';

vi.mock('../../shared/api/account/get-public-shop-by-slug/get-public-shop-by-slug');

const getPublicShopMock = vi.mocked(getPublicShopBySlug);

const CANONICAL_SHOP_SLUG = 'bazar-del-sur-b7k2m9';
const OTHER_SHOP_SLUG = 'otra-tienda-c9d8e7';

function buildShop(name: string, overrides: Partial<PublicShop> = {}): PublicShop {
  return {
    sellerAccountId: 'seller-1',
    slug: 'bazar-del-sur',
    publicId: 'b7k2m9',
    name,
    description: null,
    headerBackground: '#f8f6f3',
    headerBorder: '#3f3a35',
    primary: '#5b544e',
    accent: '#bd7228',
    componentBorder: '#d9d3cd',
    logo: null,
    ...overrides,
  };
}

const otherShop = buildShop('Otra tienda', {
  sellerAccountId: 'seller-2',
  slug: 'otra-tienda',
  publicId: 'c9d8e7',
});

function ChromeHost() {
  const [chrome, setChrome] = useState<ShopChrome>({ shop: null, themeEnabled: true });
  const location = useLocation();
  const context = useMemo<LayoutOutletContext>(
    () => ({ setShopChrome: setChrome }),
    [],
  );

  return (
    <>
      <p data-testid="chrome-shop">{chrome.shop?.name ?? 'global'}</p>
      <p data-testid="chrome-theme">{String(chrome.themeEnabled)}</p>
      <p data-testid="location">{`${location.pathname}${location.search}${location.hash}`}</p>
      <p data-testid="location-state">{JSON.stringify(location.state ?? null)}</p>
      <Link to="/">Catálogo global</Link>
      <Link to={`/shop/${OTHER_SHOP_SLUG}`}>Otra tienda</Link>
      <Outlet context={context} />
    </>
  );
}

function ShopContextProbe() {
  const { state, retry, setThemeEnabled } = useOutletContext<ShopOutletContext>();

  return (
    <div>
      <p data-testid="state">{state.status}</p>
      <p data-testid="name">{state.status === 'success' ? state.shop.name : ''}</p>
      <button type="button" onClick={retry}>
        Reintentar tienda
      </button>
      <button type="button" onClick={() => setThemeEnabled(false)}>
        Suprimir tema
      </button>
    </div>
  );
}

type Entry =
  | string
  | { pathname: string; search?: string; hash?: string; state?: unknown };

function renderScope(initialEntry: Entry = `/shop/${CANONICAL_SHOP_SLUG}`) {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route element={<ChromeHost />}>
          <Route path="/" element={<p>Página global</p>} />
          <Route path="shop/:shopSlug" element={<ShopScope />}>
            <Route index element={<ShopContextProbe />} />
            <Route path="publication/:productRef" element={<p>Detalle hijo</p>} />
          </Route>
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

function chromeShop(): string {
  return screen.getByTestId('chrome-shop').textContent ?? '';
}

function chromeTheme(): string {
  return screen.getByTestId('chrome-theme').textContent ?? '';
}

function currentLocation(): string {
  return screen.getByTestId('location').textContent ?? '';
}

describe('ShopScope', () => {
  beforeEach(() => {
    getPublicShopMock.mockReset();
    document.title = 'Friendly E-Shop';
  });

  it('publishes the shop and the enabled theme after loading', async () => {
    getPublicShopMock.mockResolvedValue(buildShop('Bazar del Sur'));

    renderScope();

    expect(screen.getByTestId('state')).toHaveTextContent('loading');
    expect(chromeShop()).toBe('global');

    await waitFor(() => expect(chromeShop()).toBe('Bazar del Sur'));
    expect(screen.getByTestId('state')).toHaveTextContent('success');
    expect(screen.getByTestId('name')).toHaveTextContent('Bazar del Sur');
    expect(chromeTheme()).toBe('true');
    expect(document.title).toBe('Friendly E-Shop');
  });

  it('restores the default chrome when leaving the shop scope', async () => {
    const user = userEvent.setup();
    getPublicShopMock.mockResolvedValue(buildShop('Bazar del Sur'));

    renderScope();
    await waitFor(() => expect(chromeShop()).toBe('Bazar del Sur'));

    await user.click(screen.getByRole('link', { name: 'Catálogo global' }));

    expect(await screen.findByText('Página global')).toBeInTheDocument();
    expect(chromeShop()).toBe('global');
    expect(chromeTheme()).toBe('true');
  });

  it('retries the shop after an error and recovers', async () => {
    const user = userEvent.setup();
    getPublicShopMock
      .mockRejectedValueOnce(new Error('network down'))
      .mockResolvedValueOnce(buildShop('Bazar del Sur'));

    renderScope();
    await waitFor(() => expect(screen.getByTestId('state')).toHaveTextContent('error'));

    await user.click(screen.getByRole('button', { name: 'Reintentar tienda' }));

    await waitFor(() => expect(chromeShop()).toBe('Bazar del Sur'));
    expect(screen.getByTestId('state')).toHaveTextContent('success');
    expect(getPublicShopMock).toHaveBeenCalledTimes(2);
  });

  it('clears the shop while a new shop is loading', async () => {
    const user = userEvent.setup();
    getPublicShopMock.mockImplementation(({ shopSlug }) =>
      shopSlug === CANONICAL_SHOP_SLUG
        ? Promise.resolve(buildShop('Bazar del Sur'))
        : new Promise(() => undefined),
    );

    renderScope();
    await waitFor(() => expect(chromeShop()).toBe('Bazar del Sur'));

    await user.click(screen.getByRole('link', { name: 'Otra tienda' }));

    expect(screen.getByTestId('state')).toHaveTextContent('loading');
    expect(chromeShop()).toBe('global');
  });

  it('suppresses the theme when a child disables it', async () => {
    const user = userEvent.setup();
    getPublicShopMock.mockResolvedValue(buildShop('Bazar del Sur'));

    renderScope();
    await waitFor(() => expect(chromeShop()).toBe('Bazar del Sur'));

    await user.click(screen.getByRole('button', { name: 'Suprimir tema' }));

    expect(chromeTheme()).toBe('false');
    expect(chromeShop()).toBe('Bazar del Sur');
  });

  it('re-enables the theme when moving to another shop', async () => {
    const user = userEvent.setup();
    getPublicShopMock.mockImplementation(({ shopSlug }) =>
      Promise.resolve(
        shopSlug === CANONICAL_SHOP_SLUG
          ? buildShop('Bazar del Sur')
          : otherShop,
      ),
    );

    renderScope();
    await waitFor(() => expect(chromeShop()).toBe('Bazar del Sur'));

    await user.click(screen.getByRole('button', { name: 'Suprimir tema' }));
    expect(chromeTheme()).toBe('false');

    await user.click(screen.getByRole('link', { name: 'Otra tienda' }));

    await waitFor(() => expect(chromeShop()).toBe('Otra tienda'));
    expect(screen.getByTestId('name')).toHaveTextContent('Otra tienda');
    expect(chromeTheme()).toBe('true');
  });

  it('redirects a previous shop slug to the canonical catalog url preserving search, hash and state', async () => {
    getPublicShopMock.mockResolvedValue(buildShop('Bazar del Sur'));

    renderScope({
      pathname: '/shop/old-slug-b7k2m9',
      search: '?name=mesa&page=2&size=48',
      hash: '#resultados',
      state: { from: { shopSlug: CANONICAL_SHOP_SLUG, name: 'mesa', page: 2, size: 48 } },
    });

    await waitFor(() =>
      expect(currentLocation()).toBe(
        `/shop/${CANONICAL_SHOP_SLUG}?name=mesa&page=2&size=48#resultados`,
      ),
    );
    expect(screen.getByTestId('location-state')).toHaveTextContent(
      '"from":{"shopSlug":"bazar-del-sur-b7k2m9","name":"mesa","page":2,"size":48}',
    );
    expect(await screen.findByTestId('name')).toHaveTextContent('Bazar del Sur');
  });

  it('redirects a previous shop slug in a nested detail preserving the child path', async () => {
    getPublicShopMock.mockResolvedValue(buildShop('Bazar del Sur'));

    renderScope({
      pathname: '/shop/old-slug-b7k2m9/publication/zapatillas-urbanas-p4x8q1',
      search: '?name=mesa',
      hash: '#detalle',
    });

    await waitFor(() =>
      expect(currentLocation()).toBe(
        `/shop/${CANONICAL_SHOP_SLUG}/publication/zapatillas-urbanas-p4x8q1?name=mesa#detalle`,
      ),
    );
    expect(await screen.findByText('Detalle hijo')).toBeInTheDocument();
  });

  it('does not redirect when the received shop slug is canonical', async () => {
    getPublicShopMock.mockResolvedValue(buildShop('Bazar del Sur'));

    renderScope(`/shop/${CANONICAL_SHOP_SLUG}?name=mesa`);

    await waitFor(() => expect(chromeShop()).toBe('Bazar del Sur'));
    expect(currentLocation()).toBe(`/shop/${CANONICAL_SHOP_SLUG}?name=mesa`);
    expect(getPublicShopMock).toHaveBeenCalledTimes(1);
  });

  it.each([
    '8f1c2b7a-3d4e-5f60-7a8b-9c0d1e2f3a4b',
    '8F1C2B7A-3D4E-5F60-7A8B-9C0D1E2F3A4B',
  ])('redirects a UUID shop slug to the global catalog without fetching', async (uuid) => {
    renderScope(`/shop/${uuid}`);

    expect(await screen.findByText('Página global')).toBeInTheDocument();
    expect(currentLocation()).toBe('/');
    expect(getPublicShopMock).not.toHaveBeenCalled();
  });

  it('redirects a missing shop to the global catalog', async () => {
    getPublicShopMock.mockResolvedValue(null);

    renderScope();

    expect(await screen.findByText('Página global')).toBeInTheDocument();
    expect(currentLocation()).toBe('/');
  });
});
