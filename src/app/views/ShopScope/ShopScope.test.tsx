import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useMemo, useState } from 'react';
import {
  Link,
  MemoryRouter,
  Outlet,
  Route,
  Routes,
  useOutletContext,
} from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getPublicShop } from '../../shared/api/account/get-public-shop/get-public-shop';
import type { PublicShop } from '../../shared/api/account/types';
import type {
  LayoutOutletContext,
  ShopChrome,
  ShopOutletContext,
} from '../../shared/config/shop-chrome';
import { ShopScope } from './ShopScope';

vi.mock('../../shared/api/account/get-public-shop/get-public-shop');

const getPublicShopMock = vi.mocked(getPublicShop);

function buildShop(name: string, overrides: Partial<PublicShop> = {}): PublicShop {
  return {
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

function ChromeHost() {
  const [chrome, setChrome] = useState<ShopChrome>({ shop: null, themeEnabled: true });
  const context = useMemo<LayoutOutletContext>(
    () => ({ setShopChrome: setChrome }),
    [],
  );

  return (
    <>
      <p data-testid="chrome-shop">{chrome.shop?.name ?? 'global'}</p>
      <p data-testid="chrome-theme">{String(chrome.themeEnabled)}</p>
      <Link to="/">Catálogo global</Link>
      <Link to="/shop/seller-2">Otra tienda</Link>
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

function renderScope(initialEntry = '/shop/seller-1') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route element={<ChromeHost />}>
          <Route path="/" element={<p>Página global</p>} />
          <Route path="shop/:sellerAccountId" element={<ShopScope />}>
            <Route index element={<ShopContextProbe />} />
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
    getPublicShopMock.mockImplementation(({ sellerAccountId }) =>
      sellerAccountId === 'seller-1'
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
    getPublicShopMock.mockImplementation(({ sellerAccountId }) =>
      Promise.resolve(buildShop(sellerAccountId === 'seller-1' ? 'Bazar del Sur' : 'Otra tienda')),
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
});
