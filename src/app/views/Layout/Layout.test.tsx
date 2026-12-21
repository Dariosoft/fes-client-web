import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useEffect, useMemo, useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes, useOutletContext } from 'react-router-dom';
import type { PublicShop } from '../../shared/api/account/types';
import type { LayoutOutletContext } from '../../shared/config/shop-chrome';
import { Layout } from './Layout';

function ShopBrandSetter({ name }: { name: string }) {
  const { setShopChrome } = useOutletContext<LayoutOutletContext>();
  const shop = useMemo<PublicShop>(
    () => ({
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
    }),
    [name],
  );

  useEffect(() => {
    setShopChrome({ shop, themeEnabled: true });

    return () => {
      setShopChrome({ shop: null, themeEnabled: true });
    };
  }, [shop, setShopChrome]);

  return <h1>Tienda</h1>;
}

const themeShop: PublicShop = {
  sellerAccountId: 'seller-1',
  slug: 'bazar-del-sur',
  publicId: 'b7k2m9',
  name: 'Bazar del Sur',
  description: 'Artículos para el hogar.',
  headerBackground: '#ffffff',
  headerBorder: '#abcdef',
  primary: '#000000',
  accent: '#112233',
  componentBorder: '#fedcba',
  logo: null,
};

function ChromeController({
  shop,
  themeEnabled,
}: {
  shop: PublicShop | null;
  themeEnabled: boolean;
}) {
  const { setShopChrome } = useOutletContext<LayoutOutletContext>();

  useEffect(() => {
    setShopChrome({ shop, themeEnabled });

    return () => {
      setShopChrome({ shop: null, themeEnabled: true });
    };
  }, [shop, themeEnabled, setShopChrome]);

  return <h1>Contenido</h1>;
}

function LogoController({ initialLogo }: { initialLogo: string | null }) {
  const { setShopChrome } = useOutletContext<LayoutOutletContext>();
  const [logo, setLogo] = useState<string | null>(initialLogo);

  useEffect(() => {
    setShopChrome({ shop: { ...themeShop, logo }, themeEnabled: true });

    return () => {
      setShopChrome({ shop: null, themeEnabled: true });
    };
  }, [logo, setShopChrome]);

  return (
    <button type="button" onClick={() => setLogo('/logo-b.svg')}>
      Cambiar logo
    </button>
  );
}

function headerLogo(container: HTMLElement): HTMLImageElement {
  const logo = container.querySelector('header img');

  if (!(logo instanceof HTMLImageElement)) {
    throw new Error('Missing header logo');
  }

  return logo;
}

function rootElement(container: HTMLElement): HTMLElement {
  const root = container.firstElementChild;

  if (!(root instanceof HTMLElement)) {
    throw new Error('Missing layout root');
  }

  return root;
}

function jsonResponse(body: unknown): Response {
  return new Response(JSON.stringify(body), {
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('Layout', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('keeps the storefront header around routed content', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse({ authenticated: false }));

    render(
      <MemoryRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<h1>Página routeada</h1>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText('Friendly E-Shop')).toBeInTheDocument();
    expect(screen.getByRole('search', { name: 'Buscar productos' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Página routeada' })).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: 'Entrar con Google' })).toBeInTheDocument();
  });

  it('replaces the default brand with the shop name from the outlet context', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse({ authenticated: false }));

    render(
      <MemoryRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<ShopBrandSetter name="Bazar del Sur" />} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    expect(await screen.findByText('Bazar del Sur')).toBeInTheDocument();
    expect(screen.queryByText('Friendly E-Shop')).not.toBeInTheDocument();
    expect(screen.getByRole('search', { name: 'Buscar productos' })).toBeInTheDocument();
  });

  it('keeps the search box available next to the account session', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(jsonResponse({ authenticated: false }));

    render(
      <MemoryRouter initialEntries={['/?name=mesa&page=2']}>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<h1>Página routeada</h1>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByRole('searchbox', { name: 'Buscar productos por nombre' })).toHaveValue(
      'mesa',
    );
    expect(screen.getByRole('button', { name: 'Buscar' })).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: 'Entrar con Google' })).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith('http://api.friendly-e-shop.test/accounts/session', {
      credentials: 'include',
    });
  });

  it('applies the shop theme variables on the layout root', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse({ authenticated: false }));

    const { container } = render(
      <MemoryRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<ChromeController shop={themeShop} themeEnabled />} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    await waitFor(() => expect(screen.getByText('Bazar del Sur')).toBeInTheDocument());

    const root = rootElement(container);

    expect(root.style.getPropertyValue('--color-header-bg')).toBe('#ffffff');
    expect(root.style.getPropertyValue('--color-header-border')).toBe('#abcdef');
    expect(root.style.getPropertyValue('--color-primary')).toBe('#000000');
    expect(root.style.getPropertyValue('--color-accent')).toBe('#112233');
    expect(root.style.getPropertyValue('--color-border')).toBe('#fedcba');
    expect(root.style.getPropertyValue('--color-brand')).toBe('#000000');
    expect(root.style.getPropertyValue('--color-on-header')).toBe('#000000');
  });

  it('uses the base tokens and the header classes outside a shop theme', () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse({ authenticated: false }));

    const { container } = render(
      <MemoryRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<h1>Contenido global</h1>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    const root = rootElement(container);

    expect(root.style.getPropertyValue('--color-primary')).toBe('');
    expect(screen.getByRole('banner')).toHaveClass('bg-header-bg');
    expect(screen.getByRole('banner')).toHaveClass('border-header-border');
  });

  it('suppresses the theme but keeps the shop identity when disabled', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse({ authenticated: false }));

    const { container } = render(
      <MemoryRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<ChromeController shop={themeShop} themeEnabled={false} />} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    await waitFor(() => expect(screen.getByText('Bazar del Sur')).toBeInTheDocument());

    const root = rootElement(container);

    expect(root.style.getPropertyValue('--color-primary')).toBe('');
    expect(screen.getByText('Bazar del Sur')).toHaveClass('text-brand');
  });

  it('shows the shop logo in the header when it exists', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse({ authenticated: false }));

    const { container } = render(
      <MemoryRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<LogoController initialLogo="/logo-a.svg" />} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    await waitFor(() => expect(screen.getByText('Bazar del Sur')).toBeInTheDocument());
    expect(headerLogo(container)).toHaveAttribute('src', '/logo-a.svg');
  });

  it('keeps the default SVG when the shop has no logo', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse({ authenticated: false }));

    const { container } = render(
      <MemoryRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<LogoController initialLogo={null} />} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    await waitFor(() => expect(screen.getByText('Bazar del Sur')).toBeInTheDocument());
    expect(headerLogo(container)).toHaveAttribute('src', '/favicon.svg');
  });

  it('falls back to the default SVG when the logo fails to load', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse({ authenticated: false }));

    const { container } = render(
      <MemoryRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<LogoController initialLogo="/broken.svg" />} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    await waitFor(() => expect(screen.getByText('Bazar del Sur')).toBeInTheDocument());

    fireEvent.error(headerLogo(container));

    expect(headerLogo(container)).toHaveAttribute('src', '/favicon.svg');
  });

  it('resets the logo fallback when the logo URL changes', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse({ authenticated: false }));

    const { container } = render(
      <MemoryRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<LogoController initialLogo="/broken.svg" />} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    await waitFor(() => expect(screen.getByText('Bazar del Sur')).toBeInTheDocument());
    fireEvent.error(headerLogo(container));
    expect(headerLogo(container)).toHaveAttribute('src', '/favicon.svg');

    fireEvent.click(screen.getByRole('button', { name: 'Cambiar logo' }));

    await waitFor(() =>
      expect(headerLogo(container)).toHaveAttribute('src', '/logo-b.svg'),
    );
  });
});
