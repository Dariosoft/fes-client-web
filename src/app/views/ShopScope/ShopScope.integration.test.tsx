import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { Layout } from '../Layout/Layout';
import { PublicationDetail } from '../PublicationDetail/PublicationDetail';
import { SellerShop } from '../SellerShop/SellerShop';
import { ShopPublicationDetail } from '../ShopPublicationDetail/ShopPublicationDetail';
import { Storefront } from '../Storefront/Storefront';
import { ShopScope } from './ShopScope';

const shop = {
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
};

function respond(url: URL): Response {
  if (url.pathname === '/accounts/session') {
    return jsonResponse({ authenticated: false });
  }

  if (url.pathname === '/accounts/shops/seller-1') {
    return jsonResponse(shop);
  }

  if (url.pathname === '/catalog/publication/product-1') {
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

  return <p data-testid="location">{`${location.pathname}${location.search}`}</p>;
}

function renderApp(initialEntry: string) {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <LocationProbe />
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Storefront />} />
          <Route path="publication/:id" element={<PublicationDetail />} />
          <Route path="shop/:sellerAccountId" element={<ShopScope />}>
            <Route index element={<SellerShop />} />
            <Route path="publication/:id" element={<ShopPublicationDetail />} />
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
    tracker = { catalogRequests: [] };

    vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      const url = toUrl(input);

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
    const { container } = renderApp('/shop/seller-1');

    expect(await screen.findByText('Bazar del Sur')).toBeInTheDocument();
    expect(await screen.findByRole('heading', { level: 2, name: 'Mesa ratona' })).toBeInTheDocument();
    expect(screen.getByRole('contentinfo')).toHaveTextContent('Artículos para el hogar.');
    await waitFor(() => expect(themeVariable(container)).toBe(shop.headerBackground));

    await user.click(screen.getByRole('link', { name: 'Ver Mesa ratona' }));

    await waitFor(() =>
      expect(currentLocation()).toBe('/shop/seller-1/publication/product-1'),
    );
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Mesa ratona' }),
    ).toBeInTheDocument();
    expect(screen.getAllByText('Bazar del Sur').length).toBeGreaterThan(0);
    await waitFor(() => expect(themeVariable(container)).toBe(shop.headerBackground));

    await user.click(screen.getByRole('link', { name: 'Volver al catálogo' }));

    await waitFor(() => expect(currentLocation()).toBe('/shop/seller-1'));
    expect(await screen.findByRole('heading', { level: 2, name: 'Mesa ratona' })).toBeInTheDocument();
  });

  it('searches inside the shop or the whole catalog from the nested detail', async () => {
    const user = userEvent.setup();
    const { container } = renderApp('/shop/seller-1/publication/product-1');

    await screen.findByRole('heading', { level: 1, name: 'Mesa ratona' });
    expect(shopCheckbox()).toBeChecked();
    await waitFor(() => expect(themeVariable(container)).toBe(shop.headerBackground));

    await user.type(searchbox(), 'silla{Enter}');

    await waitFor(() =>
      expect(currentLocation()).toBe('/shop/seller-1?name=silla&page=1'),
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
    renderApp('/shop/seller-1?name=mesa&page=2&size=48');

    await screen.findByRole('heading', { level: 2, name: 'Resultado de mesa' });
    await user.click(screen.getByRole('link', { name: 'Ver Resultado de mesa' }));

    await waitFor(() =>
      expect(currentLocation()).toBe('/shop/seller-1/publication/product-1'),
    );

    const backLink = await screen.findByRole('link', { name: 'Volver al catálogo' });

    expect(backLink).toHaveAttribute('href', '/shop/seller-1?name=mesa&page=2&size=48');

    await user.click(backLink);

    await waitFor(() =>
      expect(currentLocation()).toBe('/shop/seller-1?name=mesa&page=2&size=48'),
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

    const { container } = renderApp('/shop/seller-1/publication/product-1');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Publicación no encontrada' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Volver al catálogo' })).toHaveAttribute(
      'href',
      '/shop/seller-1',
    );
    expect(await screen.findByText('Bazar del Sur')).toBeInTheDocument();
    await waitFor(() => expect(themeVariable(container)).toBe(''));
  });

  it('returns to the default shop catalog on a direct nested detail entry', async () => {
    const user = userEvent.setup();
    const { container } = renderApp('/shop/seller-1/publication/product-1');

    await screen.findByRole('heading', { level: 1, name: 'Mesa ratona' });
    await waitFor(() => expect(themeVariable(container)).toBe(shop.headerBackground));

    const backLink = screen.getByRole('link', { name: 'Volver al catálogo' });

    expect(backLink).toHaveAttribute('href', '/shop/seller-1');

    await user.click(backLink);

    await waitFor(() => expect(currentLocation()).toBe('/shop/seller-1'));
    expect(await screen.findByRole('heading', { level: 2, name: 'Mesa ratona' })).toBeInTheDocument();
  });

  it('keeps the shop page operational without a theme when the shop read fails', async () => {
    const user = userEvent.setup();
    let shopAttempts = 0;

    vi.mocked(globalThis.fetch).mockImplementation((input) => {
      const url = toUrl(input);

      if (url.pathname === '/accounts/shops/seller-1') {
        shopAttempts += 1;

        return Promise.resolve(
          shopAttempts === 1 ? jsonResponse({}, 503) : jsonResponse(shop),
        );
      }

      return Promise.resolve(respond(url));
    });

    const { container } = renderApp('/shop/seller-1');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No pudimos cargar la tienda. Revisá tu conexión e intentá de nuevo.',
    );
    expect(currentLocation()).toBe('/shop/seller-1');
    expect(themeVariable(container)).toBe('');
    expect(headerLogoSrc(container)).toBe('/favicon.svg');

    await user.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(await screen.findByText('Bazar del Sur')).toBeInTheDocument();
    await waitFor(() => expect(themeVariable(container)).toBe(shop.headerBackground));
    expect(shopAttempts).toBe(2);
  });
});
