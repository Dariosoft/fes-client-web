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
import { Storefront } from '../Storefront/Storefront';
import { PublicationDetail } from './PublicationDetail';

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
  images: [{ id: 'image-1', url: 'https://cdn.fes.test/mesa.webp' }],
};

const publicationSummary = {
  id: 'product-1',
  slug: 'product-1-slug',
  publicId: 'pub-product-1',
  name: 'Mesa ratona',
  price: 45999.5,
  currency: 'ARS',
  stock: 2,
  category: null,
  images: [{ id: 'image-1', url: 'https://cdn.fes.test/mesa.webp' }],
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

function respond(url: URL): Response {
  if (url.pathname === '/accounts/session') {
    return jsonResponse({ authenticated: false });
  }

  if (url.pathname.startsWith('/catalog/publication/')) {
    return jsonResponse(publicationDetail);
  }

  if (url.pathname === '/catalog/publication') {
    const page = Number(url.searchParams.get('page') ?? '1');
    const size = Number(url.searchParams.get('size') ?? '24');

    return jsonResponse({
      items: [publicationSummary],
      page,
      size,
      totalItems: 145,
      totalPages: 3,
    });
  }

  if (url.pathname === '/accounts/shops/by-account/seller-1') {
    return jsonResponse({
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
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

function currentLocation(): string {
  return screen.getByTestId('location').textContent ?? '';
}

function requestedPaths(): string[] {
  return vi
    .mocked(globalThis.fetch)
    .mock.calls.map(([input]) => toUrl(input).pathname);
}

describe('PublicationDetail integration', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    vi.spyOn(globalThis, 'fetch').mockImplementation((input) =>
      Promise.resolve(respond(toUrl(input))),
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('opens the detail from a card and returns to the catalog with the search context', async () => {
    const user = userEvent.setup();
    renderApp('/?name=mesa&page=2&size=48');

    await user.click(await screen.findByRole('link', { name: 'Ver Mesa ratona' }));

    await waitFor(() => expect(currentLocation()).toBe('/publication/product-1-slug-pub-product-1'));
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Mesa ratona' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Friendly E-Shop')).toBeInTheDocument();
    expect(await screen.findByRole('heading', { level: 2, name: 'Tienda' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver tienda Bazar del Sur' })).toHaveAttribute(
      'href',
      '/shop/bazar-del-sur-b7k2m9',
    );

    await user.click(screen.getByRole('link', { name: 'Volver al catálogo' }));

    await waitFor(() => expect(currentLocation()).toBe('/?name=mesa&page=2&size=48'));
    expect(await screen.findByText('Página 2 de 3')).toBeInTheDocument();
  });

  it('keeps the global detail without a shop theme or shop search option', async () => {
    const { container } = renderApp('/publication/product-1');

    await screen.findByRole('heading', { level: 1, name: 'Mesa ratona' });

    expect(
      screen.queryByRole('checkbox', { name: 'Buscar solo dentro de esta tienda' }),
    ).not.toBeInTheDocument();
    expect(screen.getByText('Friendly E-Shop')).toBeInTheDocument();
    expect(
      screen.queryByText('Artículos para el hogar.'),
    ).not.toBeInTheDocument();

    const root = container.querySelector('.min-h-dvh');

    expect(root).toBeInstanceOf(HTMLElement);
    expect((root as HTMLElement).style.getPropertyValue('--color-primary')).toBe('');
  });

  it('opens a direct detail URL without a session and returns to the default catalog', async () => {
    const user = userEvent.setup();
    renderApp('/publication/product-1');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Mesa ratona' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Friendly E-Shop')).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: 'Entrar con Google' })).toBeInTheDocument();

    const backLink = screen.getByRole('link', { name: 'Volver al catálogo' });

    expect(backLink).toHaveAttribute('href', '/');
    await user.click(backLink);

    await waitFor(() => expect(currentLocation()).toBe('/'));
  });

  it('redirects a previous product slug with replace preserving query, hash and state', async () => {
    const state = { from: { shopSlug: null, name: 'mesa', page: 2, size: 48 } };

    renderApp({
      pathname: '/publication/old-slug-pub-product-1',
      search: '?name=mesa&page=2',
      hash: '#detalle',
      state,
    });

    await waitFor(() =>
      expect(screen.getByTestId('location')).toHaveTextContent(
        '/publication/product-1-slug-pub-product-1?name=mesa&page=2#detalle',
      ),
    );
    expect(screen.getByTestId('location-state')).toHaveTextContent(
      '"from":{"shopSlug":null,"name":"mesa","page":2,"size":48}',
    );
    expect(screen.getByTestId('navigation-type')).toHaveTextContent('REPLACE');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Mesa ratona' }),
    ).toBeInTheDocument();
  });

  it('shows the detail without redirecting for the plain public id', async () => {
    renderApp('/publication/pub-product-1');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Mesa ratona' }),
    ).toBeInTheDocument();
    expect(currentLocation()).toBe('/publication/pub-product-1');
    expect(screen.getByTestId('navigation-type')).toHaveTextContent('POP');
  });

  it('keeps the canonical product url without redirecting', async () => {
    renderApp('/publication/product-1-slug-pub-product-1');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Mesa ratona' }),
    ).toBeInTheDocument();
    expect(currentLocation()).toBe('/publication/product-1-slug-pub-product-1');
    expect(screen.getByTestId('navigation-type')).toHaveTextContent('POP');
  });

  it('shows not found for a UUID product ref without querying the publication', async () => {
    document.title = 'Friendly E-Shop';

    renderApp('/publication/8f1c2b7a-3d4e-5f60-7a8b-9c0d1e2f3a4b');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Publicación no encontrada' }),
    ).toBeInTheDocument();
    expect(requestedPaths().filter((path) => path.startsWith('/catalog/publication/'))).toEqual([]);
    expect(screen.getByRole('link', { name: 'Volver al catálogo' })).toHaveAttribute('href', '/');
    expect(document.title).toBe('Friendly E-Shop');
  });

  it('shows not found for a missing publication in the global context', async () => {
    vi.mocked(globalThis.fetch).mockImplementation((input) => {
      const url = toUrl(input);

      if (url.pathname.startsWith('/catalog/publication/')) {
        return Promise.resolve(jsonResponse({}, 404));
      }

      return Promise.resolve(respond(url));
    });

    renderApp('/publication/product-1-slug-pub-product-1');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Publicación no encontrada' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Volver al catálogo' })).toHaveAttribute('href', '/');
    expect(screen.queryByRole('heading', { name: 'Tienda' })).not.toBeInTheDocument();
  });
});
