import { fireEvent, screen, waitFor } from '@testing-library/react';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Route, Routes, useOutletContext } from 'react-router-dom';
import { renderWithCart } from '../../../test/render-with-cart';
import type { PublicShop } from '../../shared/api/account/types';
import type { LayoutOutletContext } from '../../shared/config/shop-chrome';
import { clearPreloadedShop, preloadShopTheme } from '../../shared/lib/shop-theme/preload-shop-theme';
import { Layout } from './Layout';

type RenderLayoutOptions = {
  initialEntry?: string;
  childPath?: string;
};

function renderLayout(element: ReactNode, options: RenderLayoutOptions = {}) {
  const { initialEntry = '/', childPath } = options;

  return renderWithCart(
    <Routes>
      <Route element={<Layout />}>
        {childPath === undefined ? (
          <Route index element={element} />
        ) : (
          <Route path={childPath} element={element} />
        )}
      </Route>
    </Routes>,
    { initialEntries: [initialEntry], withCartProvider: false },
  );
}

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
      background: '#3f3a35',
      primary: '#5b544e',
      highlight: '#bd7228',
      card: '#d9d3cd',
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
  background: '#abcdef',
  primary: '#000000',
  highlight: '#112233',
  card: '#fedcba',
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

function toUrl(input: Parameters<typeof fetch>[0]): URL {
  if (input instanceof URL) {
    return input;
  }

  return new URL(typeof input === 'string' ? input : input.url);
}

describe('Layout', () => {
  afterEach(() => {
    clearPreloadedShop();
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('keeps the storefront header around routed content', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse({ authenticated: false }));

    renderLayout(<h1>Página routeada</h1>);

    expect(screen.getByText('Friendly E-Shop')).toBeInTheDocument();
    expect(screen.getByRole('search', { name: 'Buscar productos' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Página routeada' })).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: 'Entrar' })).toBeInTheDocument();
  });

  it('replaces the default brand with the shop name from the outlet context', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse({ authenticated: false }));

    renderLayout(<ShopBrandSetter name="Bazar del Sur" />);

    expect(await screen.findByText('Bazar del Sur')).toBeInTheDocument();
    expect(screen.queryByText('Friendly E-Shop')).not.toBeInTheDocument();
    expect(screen.getByRole('search', { name: 'Buscar productos' })).toBeInTheDocument();
  });

  it('keeps the search box available next to the account session', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(jsonResponse({ authenticated: false }));

    renderLayout(<h1>Página routeada</h1>, { initialEntry: '/?name=mesa&page=2' });

    expect(screen.getByRole('searchbox', { name: 'Buscar productos por nombre' })).toHaveValue(
      'mesa',
    );
    expect(screen.getByRole('button', { name: 'Buscar' })).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: 'Entrar' })).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith('http://api.friendly-e-shop.test/accounts/session', {
      credentials: 'include',
    });
  });

  it('applies the shop theme variables on the layout root', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse({ authenticated: false }));

    const { container } = renderLayout(
      <ChromeController shop={themeShop} themeEnabled />,
    );

    await waitFor(() => expect(screen.getByText('Bazar del Sur')).toBeInTheDocument());

    const root = rootElement(container);

    expect(root.style.getPropertyValue('--color-header-bg')).toBe('#ffffff');
    expect(root.style.getPropertyValue('--color-on-header')).toBe('#111111');
    expect(root.style.getPropertyValue('--color-background')).toBe('#abcdef');
    expect(root.style.getPropertyValue('--color-foreground')).toBe('#111111');
    expect(root.style.getPropertyValue('--color-popup')).not.toBe('');
    expect(root.style.getPropertyValue('--color-popup-foreground')).not.toBe('');
    expect(root.style.getPropertyValue('--color-card')).toBe('#fedcba');
    expect(root.style.getPropertyValue('--color-card-foreground')).not.toBe('');
    expect(root.style.getPropertyValue('--color-primary')).toBe('#000000');
    expect(root.style.getPropertyValue('--color-on-primary')).toBe('#ffffff');
    expect(root.style.getPropertyValue('--color-highlight')).toBe('#112233');
    expect(root.style.getPropertyValue('--color-on-highlight')).toBe('#ffffff');
    expect(root.style.getPropertyValue('--color-border')).toBe('#000000');
    expect(root.style.getPropertyValue('--color-header-border')).toBe('');
    expect(root.style.getPropertyValue('--color-accent')).toBe('');
    expect(root.style.getPropertyValue('--color-brand')).toBe('');
  });

  it('keeps the seller shop theme on the auth page when navigation state carries it', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse({ authenticated: false }));

    const { container } = renderWithCart(
      <Routes>
        <Route element={<Layout />}>
          <Route path="auth" element={<h1>Tu cuenta</h1>} />
        </Route>
      </Routes>,
      {
        initialEntries: [
          {
            pathname: '/auth',
            state: { shopChrome: { shop: themeShop, themeEnabled: true } },
          },
        ],
        withCartProvider: false,
      },
    );

    expect(await screen.findByText('Tu cuenta')).toBeInTheDocument();
    const root = rootElement(container);
    expect(root.style.getPropertyValue('--color-header-bg')).toBe('#ffffff');
    expect(root.style.getPropertyValue('--color-background')).toBe('#abcdef');
    expect(root.style.getPropertyValue('--color-primary')).toBe('#000000');
    expect(screen.queryByRole('banner')).not.toBeInTheDocument();
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();
  });

  it('uses a preloaded shop theme on the first render before child effects run', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      const url = toUrl(input);

      if (url.pathname === '/accounts/session') {
        return Promise.resolve(jsonResponse({ authenticated: false }));
      }

      return Promise.resolve(
        jsonResponse({
          sellerAccountId: themeShop.sellerAccountId,
          slug: themeShop.slug,
          publicId: themeShop.publicId,
          name: themeShop.name,
          description: themeShop.description,
          headerBackground: themeShop.headerBackground,
          background: themeShop.background,
          primary: themeShop.primary,
          highlight: themeShop.highlight,
          card: themeShop.card,
          logoUrl: null,
        }),
      );
    });
    await preloadShopTheme('/shop/bazar-del-sur-b7k2m9');

    const { container } = renderLayout(<h1>Contenido</h1>);

    const root = rootElement(container);

    expect(root.style.getPropertyValue('--color-header-bg')).toBe('#ffffff');
    expect(screen.getByText('Bazar del Sur')).toBeInTheDocument();
    expect(screen.getByRole('banner')).toHaveClass('border-highlight');
  });

  it('uses the base tokens and the header classes outside a shop theme', () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse({ authenticated: false }));

    const { container } = renderLayout(<h1>Contenido global</h1>);

    const root = rootElement(container);

    expect(root.style.getPropertyValue('--color-primary')).toBe('');
    expect(screen.getByRole('banner')).toHaveClass('bg-header-bg');
    expect(screen.getByRole('banner')).toHaveClass('border-highlight');
  });

  it('suppresses the theme but keeps the shop identity when disabled', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse({ authenticated: false }));

    const { container } = renderLayout(
      <ChromeController shop={themeShop} themeEnabled={false} />,
    );

    await waitFor(() => expect(screen.getByText('Bazar del Sur')).toBeInTheDocument());

    const root = rootElement(container);

    expect(root.style.getPropertyValue('--color-primary')).toBe('');
    expect(screen.getByText('Bazar del Sur')).toHaveClass('text-on-header');
  });

  it('shows the shop logo in the header when it exists', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse({ authenticated: false }));

    const { container } = renderLayout(<LogoController initialLogo="/logo-a.svg" />);

    await waitFor(() => expect(screen.getByText('Bazar del Sur')).toBeInTheDocument());
    expect(headerLogo(container)).toHaveAttribute('src', '/logo-a.svg');
    expect(headerLogo(container)).toHaveClass('border-highlight');
  });

  it('keeps the default SVG when the shop has no logo', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse({ authenticated: false }));

    const { container } = renderLayout(<LogoController initialLogo={null} />);

    await waitFor(() => expect(screen.getByText('Bazar del Sur')).toBeInTheDocument());
    expect(headerLogo(container)).toHaveAttribute('src', '/favicon.svg');
  });

  it('falls back to the default SVG when the logo fails to load', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse({ authenticated: false }));

    const { container } = renderLayout(<LogoController initialLogo="/broken.svg" />);

    await waitFor(() => expect(screen.getByText('Bazar del Sur')).toBeInTheDocument());

    fireEvent.error(headerLogo(container));

    expect(headerLogo(container)).toHaveAttribute('src', '/favicon.svg');
  });

  it('keeps the cart control visible with the responsive header positions', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse({ authenticated: false }));

    renderLayout(<h1>Contenido</h1>);

    const header = screen.getByRole('banner');

    expect(header).toHaveClass(
      'grid-cols-[auto_minmax(0,1fr)_auto]',
      'sm:grid-cols-[auto_minmax(0,auto)_minmax(0,1fr)]',
      'gap-x-1.5',
    );

    const cart = screen.getByRole('button', { name: 'Abrir carrito, 0 carritos' });

    expect(cart).toHaveClass('col-start-3', 'row-start-1', 'justify-self-end');
    expect(cart.querySelector('svg')).toHaveClass('size-7');
    expect(screen.getByText('Friendly E-Shop').parentElement).toHaveClass(
      'col-start-2',
      'row-start-1',
      'sm:col-start-2',
    );

    const accountTrigger = await screen.findByRole('button', {
      name: 'Entrar',
    });

    expect(accountTrigger.parentElement).toHaveClass(
      'col-start-1',
      'row-start-1',
      'sm:contents',
    );

    const searchContainer = screen.getByRole('search', {
      name: 'Buscar productos',
    }).parentElement;
    const cartGroup = cart.parentElement;

    expect(cartGroup).toHaveClass(
      'contents',
      'sm:col-start-3',
      'sm:row-start-1',
      'sm:flex',
      'sm:items-center',
      'sm:justify-end',
      'sm:gap-3',
    );
    expect(searchContainer?.parentElement).toBe(cartGroup);
    expect(searchContainer).toHaveClass(
      'col-span-3',
      'row-start-2',
      'sm:w-full',
      'sm:max-w-md',
    );
  });

  it('keeps the cart icon visible on shop routes', () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse({ authenticated: false }));

    renderLayout(<h1>Tienda</h1>, {
      initialEntry: '/shop/bazar-del-sur-b7k2m9',
      childPath: 'shop/:shopSlug',
    });

    expect(screen.getByRole('button', { name: 'Abrir carrito, 0 unidades en esta tienda' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Tienda' })).toBeInTheDocument();
  });

  it('resets the logo fallback when the logo URL changes', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse({ authenticated: false }));

    const { container } = renderLayout(<LogoController initialLogo="/broken.svg" />);

    await waitFor(() => expect(screen.getByText('Bazar del Sur')).toBeInTheDocument());
    fireEvent.error(headerLogo(container));
    expect(headerLogo(container)).toHaveAttribute('src', '/favicon.svg');

    fireEvent.click(screen.getByRole('button', { name: 'Cambiar logo' }));

    await waitFor(() =>
      expect(headerLogo(container)).toHaveAttribute('src', '/logo-b.svg'),
    );
  });
});
