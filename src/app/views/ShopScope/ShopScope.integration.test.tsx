import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  MemoryRouter,
  Route,
  Routes,
  useLocation,
  useNavigationType,
} from 'react-router-dom';
import { Layout } from '../Layout/Layout';
import { PublicationDetail } from '../PublicationDetail/PublicationDetail';
import { SellerShop } from '../SellerShop/SellerShop';
import { ShopPublicationDetail } from '../ShopPublicationDetail/ShopPublicationDetail';
import { Storefront } from '../Storefront/Storefront';
import { ShopScope } from './ShopScope';

const shop = {
  sellerAccountId: 'seller-1',
  slug: 'bazar-del-sur',
  publicId: 'b7k2m9',
  name: 'Bazar del Sur',
  description: 'Artículos para el hogar.',
  headerBackground: '#f8f6f3',
  headerBorder: '#3f3a35',
  primary: '#5b544e',
  accent: '#bd7228',
  componentBorder: '#d9d3cd',
  logo: null,
};

const publicationDetail = {
  id: 'product-1',
  slug: 'product-1-slug',
  publicId: 'pub-product-1',
  name: 'Mesa ratona',
  price: 45999.5,
  currency: 'ARS',
  stock: 2,
  description: 'Madera maciza con terminación natural.',
  sellerAccountId: 'seller-1',
  category: null,
  images: [],
};

function toUrl(input: Parameters<typeof fetch>[0]): URL {
  if (input instanceof URL) {
    return input;
  }

  return new URL(typeof input === 'string' ? input : input.url);
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

type FetchTracker = {
  catalogRequests: URL[];
  sessionRequests: number;
  shopRequests: string[];
  publicationRequests: string[];
};

function respond(url: URL): Response {
  if (url.pathname === '/accounts/session') {
    return jsonResponse({ authenticated: false });
  }

  if (
    url.pathname === '/accounts/shops/bazar-del-sur-b7k2m9' ||
    url.pathname === '/accounts/shops/old-slug-b7k2m9'
  ) {
    return jsonResponse(shop);
  }

  if (url.pathname.startsWith('/catalog/publication/')) {
    return jsonResponse(publicationDetail);
  }

  if (url.pathname === '/catalog/publication') {
    const page = Number(url.searchParams.get('page') ?? '1');
    const size = Number(url.searchParams.get('size') ?? '24');
    const term = url.searchParams.get('name');
    const name = term === null ? 'Mesa ratona' : `Resultado de ${term}`;

    return jsonResponse({
      items: [{ ...publicationDetail, name }],
      page,
      size,
      totalItems: 48,
      totalPages: 2,
    });
  }

  return jsonResponse({}, 404);
}

function LocationProbe() {
  const location = useLocation();
  const navigationType = useNavigationType();

  return (
    <>
      <p data-testid="location">{`${location.pathname}${location.search}${location.hash}`}</p>
      <p data-testid="location-state">{JSON.stringify(location.state ?? null)}</p>
      <p data-testid="navigation-type">{navigationType}</p>
    </>
  );
}

type Entry =
  | string
  | { pathname: string; search?: string; hash?: string; state?: unknown };

function renderApp(initialEntry: Entry) {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <LocationProbe />
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Storefront />} />
          <Route path="publication/:productRef" element={<PublicationDetail />} />
          <Route path="shop/:shopSlug" element={<ShopScope />}>
            <Route index element={<SellerShop />} />
            <Route path="publication/:productRef" element={<ShopPublicationDetail />} />
          </Route>
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

function currentLocation(): string {
  return screen.getByTestId('location').textContent ?? '';
}

function themeVariable(container: HTMLElement): string {
  const root = container.querySelector('.min-h-dvh');

  if (!(root instanceof HTMLElement)) {
    throw new Error('Missing layout root');
  }

  return root.style.getPropertyValue('--color-header-bg');
}

function headerLogoSrc(container: HTMLElement): string {
  const logo = container.querySelector('header img');

  if (!(logo instanceof HTMLImageElement)) {
    throw new Error('Missing header logo');
  }

  return logo.getAttribute('src') ?? '';
}

function shopCheckbox(): HTMLElement {
  return screen.getByRole('checkbox', { name: 'Buscar solo dentro de esta tienda' });
}

function searchbox(): HTMLElement {
  return screen.getByRole('searchbox', { name: 'Buscar productos por nombre' });
}

describe('ShopScope integration', () => {
  let tracker: FetchTracker;

  beforeEach(() => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    tracker = {
      catalogRequests: [],
      sessionRequests: 0,
      shopRequests: [],
      publicationRequests: [],
    };

    vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      const url = toUrl(input);

      if (url.pathname === '/accounts/session') {
        tracker.sessionRequests += 1;
      }

      if (url.pathname.startsWith('/accounts/shops/')) {
        tracker.shopRequests.push(url.pathname);
      }

      if (url.pathname.startsWith('/catalog/publication/')) {
        tracker.publicationRequests.push(url.pathname);
      }

      if (url.pathname === '/catalog/publication') {
        tracker.catalogRequests.push(url);
      }

      return Promise.resolve(respond(url));
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('navigates from the shop catalog to the themed nested detail and back', async () => {
    const user = userEvent.setup();
    const { container } = renderApp('/shop/bazar-del-sur-b7k2m9');

    expect(await screen.findByText('Bazar del Sur')).toBeInTheDocument();
    expect(await screen.findByRole('heading', { level: 2, name: 'Mesa ratona' })).toBeInTheDocument();
    expect(screen.getByRole('contentinfo')).toHaveTextContent('Artículos para el hogar.');
    await waitFor(() => expect(themeVariable(container)).toBe(shop.headerBackground));

    await user.click(screen.getByRole('link', { name: 'Ver Mesa ratona' }));

    await waitFor(() =>
      expect(currentLocation()).toBe('/shop/bazar-del-sur-b7k2m9/publication/product-1-slug-pub-product-1'),
    );
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Mesa ratona' }),
    ).toBeInTheDocument();
    expect(screen.getAllByText('Bazar del Sur').length).toBeGreaterThan(0);
    await waitFor(() => expect(themeVariable(container)).toBe(shop.headerBackground));

    await user.click(screen.getByRole('link', { name: 'Volver al catálogo' }));

    await waitFor(() => expect(currentLocation()).toBe('/shop/bazar-del-sur-b7k2m9'));
    expect(await screen.findByRole('heading', { level: 2, name: 'Mesa ratona' })).toBeInTheDocument();
  });

  it('searches inside the shop or the whole catalog from the nested detail', async () => {
    const user = userEvent.setup();
    const { container } = renderApp('/shop/bazar-del-sur-b7k2m9/publication/product-1');

    await screen.findByRole('heading', { level: 1, name: 'Mesa ratona' });
    expect(shopCheckbox()).toBeChecked();
    await waitFor(() => expect(themeVariable(container)).toBe(shop.headerBackground));

    await user.type(searchbox(), 'silla{Enter}');

    await waitFor(() =>
      expect(currentLocation()).toBe('/shop/bazar-del-sur-b7k2m9?name=silla&page=1'),
    );
    expect(await screen.findByText('Bazar del Sur')).toBeInTheDocument();
    expect(tracker.catalogRequests.at(-1)?.searchParams.get('sellerAccountId')).toBe('seller-1');

    await user.click(shopCheckbox());
    await user.clear(searchbox());
    await user.type(searchbox(), 'mesa{Enter}');

    await waitFor(() => expect(currentLocation()).toBe('/?name=mesa&page=1'));
    expect(await screen.findByText('Friendly E-Shop')).toBeInTheDocument();
    expect(
      screen.queryByRole('checkbox', { name: 'Buscar solo dentro de esta tienda' }),
    ).not.toBeInTheDocument();
    expect(themeVariable(container)).toBe('');
    expect(tracker.catalogRequests.at(-1)?.searchParams.get('sellerAccountId')).toBeNull();
  });

  it('keeps the shop, term, page and size when returning from the nested detail', async () => {
    const user = userEvent.setup();
    renderApp('/shop/bazar-del-sur-b7k2m9?name=mesa&page=2&size=48');

    await screen.findByRole('heading', { level: 2, name: 'Resultado de mesa' });
    await user.click(screen.getByRole('link', { name: 'Ver Resultado de mesa' }));

    await waitFor(() =>
      expect(currentLocation()).toBe('/shop/bazar-del-sur-b7k2m9/publication/product-1-slug-pub-product-1'),
    );

    const backLink = await screen.findByRole('link', { name: 'Volver al catálogo' });

    expect(backLink).toHaveAttribute('href', '/shop/bazar-del-sur-b7k2m9?name=mesa&page=2&size=48');

    await user.click(backLink);

    await waitFor(() =>
      expect(currentLocation()).toBe('/shop/bazar-del-sur-b7k2m9?name=mesa&page=2&size=48'),
    );
    expect(tracker.catalogRequests.at(-1)?.searchParams.get('sellerAccountId')).toBe('seller-1');
    expect(tracker.catalogRequests.at(-1)?.searchParams.get('page')).toBe('2');
    expect(tracker.catalogRequests.at(-1)?.searchParams.get('size')).toBe('48');
  });

  it('treats another seller publication as not found without the theme', async () => {
    vi.mocked(globalThis.fetch).mockImplementation((input) => {
      const url = toUrl(input);

      if (url.pathname === '/catalog/publication/product-1') {
        return Promise.resolve(
          jsonResponse({ ...publicationDetail, sellerAccountId: 'seller-2' }),
        );
      }

      return Promise.resolve(respond(url));
    });

    const { container } = renderApp('/shop/bazar-del-sur-b7k2m9/publication/product-1');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Publicación no encontrada' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Volver al catálogo' })).toHaveAttribute(
      'href',
      '/shop/bazar-del-sur-b7k2m9',
    );
    expect(await screen.findByText('Bazar del Sur')).toBeInTheDocument();
    await waitFor(() => expect(themeVariable(container)).toBe(''));
  });

  it('returns to the default shop catalog on a direct nested detail entry', async () => {
    const user = userEvent.setup();
    const { container } = renderApp('/shop/bazar-del-sur-b7k2m9/publication/product-1');

    await screen.findByRole('heading', { level: 1, name: 'Mesa ratona' });
    await waitFor(() => expect(themeVariable(container)).toBe(shop.headerBackground));

    const backLink = screen.getByRole('link', { name: 'Volver al catálogo' });

    expect(backLink).toHaveAttribute('href', '/shop/bazar-del-sur-b7k2m9');

    await user.click(backLink);

    await waitFor(() => expect(currentLocation()).toBe('/shop/bazar-del-sur-b7k2m9'));
    expect(await screen.findByRole('heading', { level: 2, name: 'Mesa ratona' })).toBeInTheDocument();
  });

  it('keeps the shop page operational without a theme when the shop read fails', async () => {
    const user = userEvent.setup();
    let shopAttempts = 0;

    vi.mocked(globalThis.fetch).mockImplementation((input) => {
      const url = toUrl(input);

      if (url.pathname === '/accounts/shops/bazar-del-sur-b7k2m9') {
        shopAttempts += 1;

        return Promise.resolve(
          shopAttempts === 1 ? jsonResponse({}, 503) : jsonResponse(shop),
        );
      }

      return Promise.resolve(respond(url));
    });

    const { container } = renderApp('/shop/bazar-del-sur-b7k2m9');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No pudimos cargar la tienda. Revisá tu conexión e intentá de nuevo.',
    );
    expect(currentLocation()).toBe('/shop/bazar-del-sur-b7k2m9');
    expect(themeVariable(container)).toBe('');
    expect(headerLogoSrc(container)).toBe('/favicon.svg');

    await user.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(await screen.findByText('Bazar del Sur')).toBeInTheDocument();
    await waitFor(() => expect(themeVariable(container)).toBe(shop.headerBackground));
    expect(shopAttempts).toBe(2);
  });

  it('redirects a previous shop slug to the canonical catalog url with replace preserving query, hash and state', async () => {
    renderApp({
      pathname: '/shop/old-slug-b7k2m9',
      search: '?name=mesa&page=2&size=48',
      hash: '#resultados',
      state: { from: { shopSlug: 'old-slug-b7k2m9', name: 'mesa', page: 2, size: 48 } },
    });

    await waitFor(() =>
      expect(screen.getByTestId('location')).toHaveTextContent(
        '/shop/bazar-del-sur-b7k2m9?name=mesa&page=2&size=48#resultados',
      ),
    );
    expect(screen.getByTestId('location-state')).toHaveTextContent(
      '"from":{"shopSlug":"old-slug-b7k2m9","name":"mesa","page":2,"size":48}',
    );
    expect(screen.getByTestId('navigation-type')).toHaveTextContent('REPLACE');
    expect(await screen.findByRole('heading', { level: 2, name: 'Resultado de mesa' })).toBeInTheDocument();
    expect(tracker.sessionRequests).toBe(1);
  });

  it('redirects a previous shop slug in a nested detail preserving child path, query, hash and state', async () => {
    renderApp({
      pathname: '/shop/old-slug-b7k2m9/publication/product-1-slug-pub-product-1',
      search: '?name=mesa',
      hash: '#detalle',
      state: { from: { shopSlug: 'old-slug-b7k2m9', name: 'mesa', page: 2, size: 48 } },
    });

    await waitFor(() =>
      expect(screen.getByTestId('location')).toHaveTextContent(
        '/shop/bazar-del-sur-b7k2m9/publication/product-1-slug-pub-product-1?name=mesa#detalle',
      ),
    );
    expect(screen.getByTestId('location-state')).toHaveTextContent(
      '"from":{"shopSlug":"old-slug-b7k2m9","name":"mesa","page":2,"size":48}',
    );
    expect(screen.getByTestId('navigation-type')).toHaveTextContent('REPLACE');
    expect(await screen.findByRole('heading', { level: 1, name: 'Mesa ratona' })).toBeInTheDocument();
    expect(tracker.sessionRequests).toBe(1);
  });

  it('redirects a previous product slug in a nested detail preserving query, hash and state', async () => {
    renderApp({
      pathname: '/shop/bazar-del-sur-b7k2m9/publication/old-slug-pub-product-1',
      search: '?name=mesa',
      hash: '#detalle',
      state: { from: { shopSlug: 'bazar-del-sur-b7k2m9', name: 'mesa', page: 2, size: 48 } },
    });

    await waitFor(() =>
      expect(screen.getByTestId('location')).toHaveTextContent(
        '/shop/bazar-del-sur-b7k2m9/publication/product-1-slug-pub-product-1?name=mesa#detalle',
      ),
    );
    expect(screen.getByTestId('location-state')).toHaveTextContent(
      '"from":{"shopSlug":"bazar-del-sur-b7k2m9","name":"mesa","page":2,"size":48}',
    );
    expect(screen.getByTestId('navigation-type')).toHaveTextContent('REPLACE');
    expect(await screen.findByRole('heading', { level: 1, name: 'Mesa ratona' })).toBeInTheDocument();
  });

  it('shows the nested detail without redirecting for the plain public id', async () => {
    renderApp('/shop/bazar-del-sur-b7k2m9/publication/pub-product-1');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Mesa ratona' }),
    ).toBeInTheDocument();
    expect(currentLocation()).toBe('/shop/bazar-del-sur-b7k2m9/publication/pub-product-1');
    expect(screen.getByTestId('navigation-type')).toHaveTextContent('POP');
  });

  it('keeps the canonical shop url without redirecting', async () => {
    renderApp('/shop/bazar-del-sur-b7k2m9');

    expect(await screen.findByText('Bazar del Sur')).toBeInTheDocument();
    expect(currentLocation()).toBe('/shop/bazar-del-sur-b7k2m9');
    expect(screen.getByTestId('navigation-type')).toHaveTextContent('POP');
  });

  it('redirects a UUID shop slug to the global catalog without querying the shop', async () => {
    renderApp('/shop/8f1c2b7a-3d4e-5f60-7a8b-9c0d1e2f3a4b');

    await waitFor(() => expect(currentLocation()).toBe('/'));
    expect(await screen.findByText('Friendly E-Shop')).toBeInTheDocument();
    expect(tracker.shopRequests).toEqual([]);
  });

  it.each([404, 400])('redirects a shop with status %i to the global catalog', async (status) => {
    vi.mocked(globalThis.fetch).mockImplementation((input) => {
      const url = toUrl(input);

      if (url.pathname.startsWith('/accounts/shops/')) {
        return Promise.resolve(jsonResponse({}, status));
      }

      return Promise.resolve(respond(url));
    });

    renderApp('/shop/bazar-del-sur-b7k2m9');

    await waitFor(() => expect(currentLocation()).toBe('/'));
    expect(await screen.findByText('Friendly E-Shop')).toBeInTheDocument();
  });

  it('shows not found for a UUID product ref in a nested detail without querying the publication', async () => {
    renderApp('/shop/bazar-del-sur-b7k2m9/publication/8f1c2b7a-3d4e-5f60-7a8b-9c0d1e2f3a4b');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Publicación no encontrada' }),
    ).toBeInTheDocument();
    expect(tracker.publicationRequests).toEqual([]);
    expect(screen.getByRole('link', { name: 'Volver al catálogo' })).toHaveAttribute(
      'href',
      '/shop/bazar-del-sur-b7k2m9',
    );
  });

  it('shows not found for a missing publication in the shop context', async () => {
    vi.mocked(globalThis.fetch).mockImplementation((input) => {
      const url = toUrl(input);

      if (url.pathname.startsWith('/catalog/publication/')) {
        return Promise.resolve(jsonResponse({}, 404));
      }

      return Promise.resolve(respond(url));
    });

    renderApp('/shop/bazar-del-sur-b7k2m9/publication/product-1-slug-pub-product-1');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Publicación no encontrada' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Volver al catálogo' })).toHaveAttribute(
      'href',
      '/shop/bazar-del-sur-b7k2m9',
    );
  });

  it('keeps the nested detail error state and retries', async () => {
    const user = userEvent.setup();
    let detailAttempts = 0;

    vi.mocked(globalThis.fetch).mockImplementation((input) => {
      const url = toUrl(input);

      if (url.pathname.startsWith('/catalog/publication/')) {
        detailAttempts += 1;

        return Promise.resolve(detailAttempts === 1 ? jsonResponse({}, 503) : respond(url));
      }

      return Promise.resolve(respond(url));
    });

    renderApp('/shop/bazar-del-sur-b7k2m9/publication/product-1-slug-pub-product-1');

    expect(await screen.findByRole('alert')).toHaveTextContent('No pudimos cargar la publicación');
    await user.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Mesa ratona' }),
    ).toBeInTheDocument();
    expect(detailAttempts).toBe(2);
  });

  it('keeps the global catalog without theme, seller filter or grouping', async () => {
    document.title = 'Friendly E-Shop';
    vi.mocked(globalThis.fetch).mockImplementation((input) => {
      const url = toUrl(input);

      if (url.pathname === '/catalog/publication') {
        tracker.catalogRequests.push(url);

        return Promise.resolve(
          jsonResponse({
            items: [
              {
                ...publicationDetail,
                category: { id: 'cat-calzado', name: 'Calzado' },
              },
            ],
            page: 1,
            size: 24,
            totalItems: 1,
            totalPages: 1,
            hasCategories: true,
          }),
        );
      }

      return Promise.resolve(respond(url));
    });

    const { container } = renderApp('/');

    expect(await screen.findByRole('heading', { level: 2, name: 'Mesa ratona' })).toBeInTheDocument();
    expect(screen.getByText('Friendly E-Shop')).toBeInTheDocument();
    expect(themeVariable(container)).toBe('');
    expect(headerLogoSrc(container)).toBe('/favicon.svg');
    expect(tracker.catalogRequests.at(-1)?.searchParams.get('sellerAccountId')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Calzado' })).not.toBeInTheDocument();
    expect(screen.queryByRole('checkbox', { name: 'Buscar solo dentro de esta tienda' })).not.toBeInTheDocument();
    expect(document.title).toBe('Friendly E-Shop');
  });
});
