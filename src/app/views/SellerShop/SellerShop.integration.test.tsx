import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import type { PublicationDetail as PublicationDetailData } from '../../shared/api/catalog/types';
import { Layout } from '../Layout/Layout';
import { PublicationDetail } from '../PublicationDetail/PublicationDetail';
import { Storefront } from '../Storefront/Storefront';
import { ShopPublicationDetail } from '../ShopPublicationDetail/ShopPublicationDetail';
import { ShopScope } from '../ShopScope/ShopScope';
import { SellerShop } from './SellerShop';

const publicationDetail: PublicationDetailData = {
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

const publicationSummary = {
  id: 'product-1',
  slug: 'product-1-slug',
  publicId: 'pub-product-1',
  name: 'Mesa ratona',
  price: 45999.5,
  currency: 'ARS',
  stock: 2,
  category: null,
  images: [],
};

const productDetailsById: Record<string, PublicationDetailData> = {
  'product-1': publicationDetail,
  'product-2': {
    ...publicationDetail,
    id: 'product-2',
    slug: 'product-2-slug',
    publicId: 'pub-product-2',
    name: 'Zapatillas urbanas',
    category: { id: 'cat-calzado', name: 'Calzado' },
  },
};

function buildShopPageItems(page: number) {
  if (page === 2) {
    return [
      {
        ...publicationSummary,
        id: 'product-5',
        slug: 'product-5-slug',
        publicId: 'pub-product-5',
        name: 'Lámpara',
        category: { id: 'cat-iluminacion', name: 'Iluminacion' },
      },
      {
        ...publicationSummary,
        id: 'product-6',
        slug: 'product-6-slug',
        publicId: 'pub-product-6',
        name: 'Almohadón',
        category: { id: 'cat-hogar', name: 'Hogar' },
      },
    ];
  }

  return [
    publicationSummary,
    {
      ...publicationSummary,
      id: 'product-2',
      slug: 'product-2-slug',
      publicId: 'pub-product-2',
      name: 'Zapatillas urbanas',
      category: { id: 'cat-calzado', name: 'Calzado' },
    },
    {
      ...publicationSummary,
      id: 'product-3',
      slug: 'product-3-slug',
      publicId: 'pub-product-3',
      name: 'Bufanda',
      category: { id: 'cat-accesorios', name: 'Accesorios' },
    },
    {
      ...publicationSummary,
      id: 'product-4',
      slug: 'product-4-slug',
      publicId: 'pub-product-4',
      name: 'Billetera',
      category: { id: 'cat-bolsos', name: 'bolsos' },
    },
  ];
}

function buildShopSearchItems(term: string, page: number) {
  if (page === 2) {
    return [
      {
        ...publicationSummary,
        id: 'product-9',
        slug: 'product-9-slug',
        publicId: 'pub-product-9',
        name: `Otro resultado de ${term}`,
        category: { id: 'cat-hogar', name: 'Hogar' },
      },
    ];
  }

  return [
    {
      ...publicationSummary,
      id: 'product-2',
      slug: 'product-2-slug',
      publicId: 'pub-product-2',
      name: `Resultado de ${term}`,
      category: { id: 'cat-calzado', name: 'Calzado' },
    },
    {
      ...publicationSummary,
      id: 'product-3',
      slug: 'product-3-slug',
      publicId: 'pub-product-3',
      name: `Accesorio de ${term}`,
      category: { id: 'cat-accesorios', name: 'Accesorios' },
    },
    {
      ...publicationSummary,
      id: 'product-1',
      slug: 'product-1-slug',
      publicId: 'pub-product-1',
      name: `Sin categoria de ${term}`,
      category: null,
    },
  ];
}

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
};

function respond(url: URL): Response {
  if (url.pathname === '/accounts/session') {
    return jsonResponse({ authenticated: false });
  }

  if (url.pathname.startsWith('/catalog/publication/')) {
    const productId = decodeURIComponent(url.pathname.split('/').at(-1) ?? '');
    const detail = Object.values(productDetailsById).find(
      (product) => product.id === productId || `${product.slug}-${product.publicId}` === productId,
    );

    return detail === undefined ? jsonResponse({}, 404) : jsonResponse(detail);
  }

  if (
    url.pathname === '/accounts/shops/seller-1' ||
    url.pathname === '/accounts/shops/bazar-del-sur-b7k2m9' ||
    url.pathname === '/accounts/shops/by-account/seller-1'
  ) {
    return jsonResponse({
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
    });
  }

  if (url.pathname === '/catalog/publication') {
    const page = Number(url.searchParams.get('page') ?? '1');
    const size = Number(url.searchParams.get('size') ?? '24');
    const term = url.searchParams.get('name');

    return jsonResponse({
      items:
        term === null
          ? buildShopPageItems(page)
          : buildShopSearchItems(term, page),
      page,
      size,
      totalItems: 6,
      totalPages: 2,
    });
  }

  return jsonResponse({}, 404);
}

function LocationProbe() {
  const location = useLocation();

  return <p data-testid="location">{`${location.pathname}${location.search}`}</p>;
}

function renderApp(initialEntry: string) {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <LocationProbe />
      <div data-testid="spa-mount-node" />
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

function shopCheckbox() {
  return screen.getByRole('checkbox', { name: 'Buscar solo dentro de esta tienda' });
}

function searchbox() {
  return screen.getByRole('searchbox', { name: 'Buscar productos por nombre' });
}

function groupLabels(): string[] {
  return Array.from(document.querySelectorAll('section[aria-labelledby] h2 button')).map(
    (button) => button.textContent?.trim() ?? '',
  );
}

describe('SellerShop integration', () => {
  let tracker: FetchTracker;

  beforeEach(() => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.friendly-e-shop.test');
    tracker = { catalogRequests: [], sessionRequests: 0 };

    vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      const url = toUrl(input);

      if (url.pathname === '/accounts/session') {
        tracker.sessionRequests += 1;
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

  it('enters the shop from the publication detail with its brand and checked scope', async () => {
    const user = userEvent.setup();
    renderApp('/publication/product-1');

    await screen.findByRole('heading', { level: 1, name: 'Mesa ratona' });
    expect(screen.getByText('Friendly E-Shop')).toBeInTheDocument();

    await user.click(await screen.findByRole('link', { name: 'Ver tienda Bazar del Sur' }));

    await waitFor(() => expect(currentLocation()).toBe('/shop/bazar-del-sur-b7k2m9'));
    expect(await screen.findByText('Bazar del Sur')).toBeInTheDocument();
    expect(shopCheckbox()).toBeChecked();
    expect(await screen.findByRole('heading', { name: 'Mesa ratona' })).toBeInTheDocument();
    expect(tracker.catalogRequests.at(-1)?.searchParams.get('sellerAccountId')).toBe('seller-1');
  });

  it('keeps the search inside the shop when the option is checked', async () => {
    const user = userEvent.setup();
    renderApp('/shop/bazar-del-sur-b7k2m9');

    await screen.findByRole('heading', { name: 'Mesa ratona' });
    const sessionRequestsAfterLoad = tracker.sessionRequests;
    await user.type(searchbox(), 'mesa{Enter}');

    await waitFor(() => expect(currentLocation()).toBe('/shop/bazar-del-sur-b7k2m9?name=mesa&page=1'));

    const lastRequest = tracker.catalogRequests.at(-1);

    expect(lastRequest?.searchParams.get('sellerAccountId')).toBe('seller-1');
    expect(lastRequest?.searchParams.get('name')).toBe('mesa');
    expect(lastRequest?.searchParams.get('page')).toBe('1');
    expect(await screen.findByText('Bazar del Sur')).toBeInTheDocument();
    expect(tracker.sessionRequests).toBe(sessionRequestsAfterLoad);
  });

  it('searches the whole catalog when the option is unchecked', async () => {
    const user = userEvent.setup();
    renderApp('/shop/bazar-del-sur-b7k2m9');

    await screen.findByRole('heading', { name: 'Mesa ratona' });
    await user.click(shopCheckbox());
    await user.type(searchbox(), 'mesa{Enter}');

    await waitFor(() => expect(currentLocation()).toBe('/?name=mesa&page=1'));

    const lastRequest = tracker.catalogRequests.at(-1);

    expect(lastRequest?.searchParams.get('sellerAccountId')).toBeNull();
    expect(lastRequest?.searchParams.get('name')).toBe('mesa');
    expect(lastRequest?.searchParams.get('page')).toBe('1');
    expect(await screen.findByText('Friendly E-Shop')).toBeInTheDocument();
    expect(
      screen.queryByRole('checkbox', { name: 'Buscar solo dentro de esta tienda' }),
    ).not.toBeInTheDocument();
  });

  it('applies an empty term with the magnifier without filtering', async () => {
    const user = userEvent.setup();
    renderApp('/shop/bazar-del-sur-b7k2m9?name=viejo');

    await screen.findByRole('heading', { name: 'Resultado de viejo' });
    const input = searchbox();

    await user.clear(input);
    fireEvent.change(input, { target: { value: '   ' } });
    await user.click(screen.getByRole('button', { name: 'Buscar' }));

    await waitFor(() => expect(currentLocation()).toBe('/shop/bazar-del-sur-b7k2m9?page=1'));
    expect(tracker.catalogRequests.at(-1)?.searchParams.get('sellerAccountId')).toBe('seller-1');
    expect(tracker.catalogRequests.at(-1)?.searchParams.get('name')).toBeNull();
  });

  it('shows the shop brand and description without changing the title', async () => {
    document.title = 'Friendly E-Shop';
    renderApp('/shop/bazar-del-sur-b7k2m9');

    expect(await screen.findByText('Bazar del Sur')).toBeInTheDocument();
    expect(screen.queryByText('Friendly E-Shop')).not.toBeInTheDocument();
    expect(document.title).toBe('Friendly E-Shop');
    expect(await screen.findByText('Artículos para el hogar.')).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: 'Entrar con Google' })).toBeInTheDocument();
    expect(screen.getByRole('search', { name: 'Buscar productos' })).toBeInTheDocument();
  });

  it.each([404, 400])(
    'redirects to the global catalog when the shop answers %i',
    async (status) => {
      vi.mocked(globalThis.fetch).mockImplementation((input) => {
        const url = toUrl(input);

        if (url.pathname === '/accounts/session') {
          return Promise.resolve(jsonResponse({ authenticated: false }));
        }

        if (url.pathname.startsWith('/accounts/shops/')) {
          return Promise.resolve(jsonResponse({}, status));
        }

        return Promise.resolve(respond(url));
      });

      renderApp('/shop/bazar-del-sur-b7k2m9');

      await waitFor(() => expect(currentLocation()).toBe('/'));
      expect(await screen.findByText('Friendly E-Shop')).toBeInTheDocument();
    },
  );

  it('keeps the shop page on a read error and retries the shop', async () => {
    const user = userEvent.setup();
    let shopAttempts = 0;

    vi.mocked(globalThis.fetch).mockImplementation((input) => {
      const url = toUrl(input);

      if (url.pathname === '/accounts/session') {
        return Promise.resolve(jsonResponse({ authenticated: false }));
      }

      if (url.pathname.startsWith('/accounts/shops/')) {
        shopAttempts += 1;

        return Promise.resolve(
          shopAttempts === 1
            ? jsonResponse({}, 503)
            : jsonResponse({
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
              }),
        );
      }

      return Promise.resolve(respond(url));
    });

    renderApp('/shop/bazar-del-sur-b7k2m9');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No pudimos cargar la tienda. Revisá tu conexión e intentá de nuevo.',
    );
    expect(currentLocation()).toBe('/shop/bazar-del-sur-b7k2m9');

    await user.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(await screen.findByText('Bazar del Sur')).toBeInTheDocument();
    expect(shopAttempts).toBe(2);
  });

  it('shows a publications error with retry without leaving the shop', async () => {
    const user = userEvent.setup();
    let catalogAttempts = 0;

    vi.mocked(globalThis.fetch).mockImplementation((input) => {
      const url = toUrl(input);

      if (url.pathname === '/accounts/session') {
        return Promise.resolve(jsonResponse({ authenticated: false }));
      }

      if (url.pathname === '/catalog/publication') {
        catalogAttempts += 1;

        return Promise.resolve(
          catalogAttempts === 1 ? jsonResponse({}, 503) : respond(url),
        );
      }

      return Promise.resolve(respond(url));
    });

    renderApp('/shop/bazar-del-sur-b7k2m9');

    expect(await screen.findByText('Bazar del Sur')).toBeInTheDocument();
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No pudimos cargar los productos. Revisá tu conexión e intentá de nuevo.',
    );
    expect(currentLocation()).toBe('/shop/bazar-del-sur-b7k2m9');

    await user.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(await screen.findByRole('heading', { name: 'Mesa ratona' })).toBeInTheDocument();
    expect(catalogAttempts).toBe(2);
  });

  it('limits the shop search term to 100 characters', async () => {
    const user = userEvent.setup();
    renderApp('/shop/bazar-del-sur-b7k2m9');

    await screen.findByRole('heading', { name: 'Mesa ratona' });
    const input = searchbox();
    fireEvent.change(input, { target: { value: 'a'.repeat(150) } });
    input.focus();
    await user.keyboard('{Enter}');

    await waitFor(() =>
      expect(currentLocation()).toBe(`/shop/bazar-del-sur-b7k2m9?name=${'a'.repeat(100)}&page=1`),
    );
  });

  it('groups the shop catalog in case-insensitive order with Sin categoria last', async () => {
    renderApp('/shop/bazar-del-sur-b7k2m9');

    expect(await screen.findByRole('heading', { name: 'Mesa ratona' })).toBeInTheDocument();
    expect(groupLabels()).toEqual(['Accesorios', 'bolsos', 'Calzado', 'Sin categoria']);
    expect(
      screen.getAllByRole('button').filter((button) => button.hasAttribute('aria-expanded')),
    ).not.toHaveLength(0);
  });

  it('opens the nested detail with the category pill from a grouped card', async () => {
    const user = userEvent.setup();
    renderApp('/shop/bazar-del-sur-b7k2m9');

    await user.click(await screen.findByRole('link', { name: 'Ver Zapatillas urbanas' }));

    await waitFor(() =>
      expect(currentLocation()).toBe('/shop/bazar-del-sur-b7k2m9/publication/product-2-slug-pub-product-2'),
    );
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Zapatillas urbanas' }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Categoría: Calzado')).toHaveTextContent('Calzado');
  });

  it('groups the shop search results consistently', async () => {
    renderApp('/shop/bazar-del-sur-b7k2m9?name=mesa&page=1');

    expect(
      await screen.findByRole('heading', { name: 'Resultado de mesa' }),
    ).toBeInTheDocument();
    expect(groupLabels()).toEqual(['Accesorios', 'Calzado', 'Sin categoria']);
    expect(tracker.catalogRequests.at(-1)?.searchParams.get('sellerAccountId')).toBe('seller-1');
    expect(tracker.catalogRequests.at(-1)?.searchParams.get('name')).toBe('mesa');
  });

  it('regroups only the new page products while keeping the search term and page size', async () => {
    const user = userEvent.setup();
    renderApp('/shop/bazar-del-sur-b7k2m9?name=mesa&page=1&size=48');

    await screen.findByRole('heading', { name: 'Resultado de mesa' });
    expect(groupLabels()).toEqual(['Accesorios', 'Calzado', 'Sin categoria']);

    await user.click(screen.getByRole('button', { name: 'Página 2' }));

    await waitFor(() =>
      expect(currentLocation()).toBe('/shop/bazar-del-sur-b7k2m9?name=mesa&page=2&size=48'),
    );
    expect(
      await screen.findByRole('heading', { name: 'Otro resultado de mesa' }),
    ).toBeInTheDocument();
    expect(groupLabels()).toEqual(['Hogar']);
    expect(screen.queryByRole('heading', { name: 'Resultado de mesa' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Calzado' })).not.toBeInTheDocument();
    expect(tracker.catalogRequests.at(-1)?.searchParams.get('name')).toBe('mesa');
    expect(tracker.catalogRequests.at(-1)?.searchParams.get('size')).toBe('48');
  });

  it('navigates to the global catalog without groups and without a full reload', async () => {
    const user = userEvent.setup();
    renderApp('/shop/bazar-del-sur-b7k2m9');

    await screen.findByRole('heading', { name: 'Mesa ratona' });
    const mountNode = screen.getByTestId('spa-mount-node');
    const sessionRequestsAfterLoad = tracker.sessionRequests;

    await user.click(shopCheckbox());
    await user.type(searchbox(), 'mesa{Enter}');

    await waitFor(() => expect(currentLocation()).toBe('/?name=mesa&page=1'));
    expect(await screen.findByText('Friendly E-Shop')).toBeInTheDocument();
    expect(groupLabels()).toEqual([]);
    expect(document.querySelector('section[aria-labelledby]')).toBeNull();
    expect(screen.getAllByRole('article').length).toBeGreaterThan(0);
    expect(tracker.sessionRequests).toBe(sessionRequestsAfterLoad);
    expect(screen.getByTestId('spa-mount-node')).toBe(mountNode);
  });
});
