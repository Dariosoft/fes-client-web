import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Route, Routes, useLocation } from 'react-router-dom';
import { renderWithCart } from '../../../test/render-with-cart';
import { getPublicShopByAccount } from '../../shared/api/account/get-public-shop-by-account/get-public-shop-by-account';
import type { PublicShop } from '../../shared/api/account/types';
import { getPublication } from '../../shared/api/catalog/get-publication/get-publication';
import type { PublicationDetail as PublicationDetailData } from '../../shared/api/catalog/types';
import { PublicationDetail } from './PublicationDetail';

vi.mock('../../shared/api/catalog/get-publication/get-publication');
vi.mock('../../shared/api/account/get-public-shop-by-account/get-public-shop-by-account');

const getPublicationMock = vi.mocked(getPublication);
const getPublicShopMock = vi.mocked(getPublicShopByAccount);

function buildPublication(overrides: Partial<PublicationDetailData> = {}): PublicationDetailData {
  return {
    id: 'product-1',
    slug: 'product-1-slug',
    publicId: 'pub-product-1',
    name: 'Zapatillas urbanas',
    price: 45999.5,
    currency: 'ARS',
    stock: 3,
    description: 'Suela de goma, talle 42, uso diario.',
    sellerAccountId: 'seller-1',
    category: null,
    images: [{ id: 'image-1', url: 'https://cdn.fes.test/zapatillas.webp' }],
    ...overrides,
  };
}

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

function LocationProbe() {
  const location = useLocation();

  return (
    <>
      <p data-testid="location">{`${location.pathname}${location.search}${location.hash}`}</p>
      <p data-testid="location-state">{JSON.stringify(location.state ?? null)}</p>
    </>
  );
}

type RenderDetailOptions = {
  productRef?: string;
  state?: unknown;
  search?: string;
  hash?: string;
};

const CANONICAL_PRODUCT_REF = 'product-1-slug-pub-product-1';

function renderDetail({
  productRef = CANONICAL_PRODUCT_REF,
  state,
  search = '',
  hash = '',
}: RenderDetailOptions = {}) {
  return renderWithCart(
    <>
      <Routes>
        <Route path="/publication/:productRef" element={<PublicationDetail />} />
        <Route path="/" element={<p>Catálogo</p>} />
      </Routes>
      <LocationProbe />
    </>,
    {
      initialEntries: [
        { pathname: `/publication/${productRef}`, search, hash, state },
      ],
    },
  );
}

describe('PublicationDetail', () => {
  beforeEach(() => {
    getPublicationMock.mockReset();
    getPublicShopMock.mockReset();
    getPublicShopMock.mockResolvedValue(null);
  });

  it('shows the loading state while keeping the back link available', () => {
    getPublicationMock.mockImplementation(() => new Promise(() => undefined));

    renderDetail();

    expect(screen.getByRole('status')).toHaveTextContent('Cargando publicación…');
    expect(screen.getByRole('link', { name: 'Volver al catálogo' })).toBeInTheDocument();
  });

  it('shows the not found state', async () => {
    getPublicationMock.mockResolvedValue(null);

    renderDetail();

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Publicación no encontrada' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Volver al catálogo' })).toBeInTheDocument();
  });

  it('shows an error and retries the publication', async () => {
    const user = userEvent.setup();
    getPublicationMock
      .mockRejectedValueOnce(new Error('network down'))
      .mockResolvedValueOnce(buildPublication());

    renderDetail();

    expect(await screen.findByRole('alert')).toHaveTextContent('No pudimos cargar la publicación');
    expect(screen.getByRole('link', { name: 'Volver al catálogo' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Zapatillas urbanas' }),
    ).toBeInTheDocument();
    expect(getPublicationMock).toHaveBeenCalledTimes(2);
  });

  it('renders the full publication with its shop', async () => {
    getPublicationMock.mockResolvedValue(buildPublication());
    getPublicShopMock.mockResolvedValue(shop);

    renderDetail();

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Zapatillas urbanas' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Zapatillas urbanas' })).toBeInTheDocument();
    expect(screen.getByText(/\$\s45\.999,50/)).toBeInTheDocument();
    expect(screen.getByText('3 disponibles')).toBeInTheDocument();
    expect(screen.getByText('Suela de goma, talle 42, uso diario.')).toBeInTheDocument();
    expect(await screen.findByRole('heading', { level: 2, name: 'Tienda' })).toBeInTheDocument();
    expect(screen.getByText('Bazar del Sur')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver tienda Bazar del Sur' })).toHaveAttribute(
      'href',
      '/shop/bazar-del-sur-b7k2m9',
    );
    expect(screen.queryByLabelText(/Categoría/)).not.toBeInTheDocument();
    expect(screen.getByLabelText('Cantidad')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Agregar al carrito' })).toBeInTheDocument();
    expect(screen.queryByText(/checkout|comprar ahora/i)).not.toBeInTheDocument();
  });

  it('renders the category pill without hiding the rest of the detail', async () => {
    getPublicationMock.mockResolvedValue(
      buildPublication({ category: { id: 'cat-1', name: 'Calzado' } }),
    );
    getPublicShopMock.mockResolvedValue(shop);

    renderDetail();

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Zapatillas urbanas' }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Categoría: Calzado')).toHaveTextContent('Calzado');
    expect(screen.getByText(/\$\s45\.999,50/)).toBeInTheDocument();
    expect(screen.getByText('3 disponibles')).toBeInTheDocument();
    expect(screen.getByText('Suela de goma, talle 42, uso diario.')).toBeInTheDocument();
    expect(await screen.findByRole('heading', { level: 2, name: 'Tienda' })).toBeInTheDocument();
  });

  it('does not render the category pill when the publication has no category', async () => {
    getPublicationMock.mockResolvedValue(buildPublication({ category: null }));

    renderDetail();

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Zapatillas urbanas' }),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText(/Categoría/)).not.toBeInTheDocument();
  });

  it('shows unlimited stock and the alternative description', async () => {
    getPublicationMock.mockResolvedValue(buildPublication({ stock: null, description: null }));

    renderDetail();

    expect(await screen.findByText('Disponible')).toBeInTheDocument();
    expect(screen.getByText('Este producto no tiene descripción.')).toBeInTheDocument();
  });

  it('hides the shop block when there is no shop', async () => {
    getPublicationMock.mockResolvedValue(buildPublication());
    getPublicShopMock.mockResolvedValue(null);

    renderDetail();

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Zapatillas urbanas' }),
    ).toBeInTheDocument();
    await waitFor(() => expect(getPublicShopMock).toHaveBeenCalledTimes(1));
    expect(screen.queryByRole('heading', { name: 'Tienda' })).not.toBeInTheDocument();
  });

  it('returns to the catalog preserving a valid search context', async () => {
    const user = userEvent.setup();
    getPublicationMock.mockResolvedValue(buildPublication());

    renderDetail({
      state: { from: { name: 'mesa', page: 2, size: 48 } },
    });

    const backLink = await screen.findByRole('link', { name: 'Volver al catálogo' });

    expect(backLink).toHaveAttribute('href', '/?name=mesa&page=2&size=48');
    await user.click(backLink);

    expect(screen.getByTestId('location')).toHaveTextContent('/?name=mesa&page=2&size=48');
  });

  it('returns to the default catalog without a valid context', async () => {
    const user = userEvent.setup();
    getPublicationMock.mockResolvedValue(buildPublication());

    renderDetail({ state: { from: { name: '', page: 0, size: 24 } } });

    const backLink = await screen.findByRole('link', { name: 'Volver al catálogo' });

    expect(backLink).toHaveAttribute('href', '/');
    await user.click(backLink);

    expect(screen.getByTestId('location')).toHaveTextContent('/');
  });

  it('redirects a previous product slug to the canonical url preserving search, hash and state', async () => {
    getPublicationMock.mockResolvedValue(buildPublication());
    const state = { from: { shopSlug: null, name: 'mesa', page: 2, size: 48 } };

    renderDetail({
      productRef: 'old-slug-pub-product-1',
      search: '?name=mesa',
      hash: '#detalle',
      state,
    });

    await waitFor(() =>
      expect(screen.getByTestId('location')).toHaveTextContent(
        `/${'publication'}/${CANONICAL_PRODUCT_REF}?name=mesa#detalle`,
      ),
    );
    expect(screen.getByTestId('location-state')).toHaveTextContent(
      '"from":{"shopSlug":null,"name":"mesa","page":2,"size":48}',
    );
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Zapatillas urbanas' }),
    ).toBeInTheDocument();
  });

  it('shows the detail without redirecting when the product ref is the plain public id', async () => {
    getPublicationMock.mockResolvedValue(buildPublication());

    renderDetail({ productRef: 'pub-product-1' });

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Zapatillas urbanas' }),
    ).toBeInTheDocument();
    expect(screen.getByTestId('location')).toHaveTextContent('/publication/pub-product-1');
    expect(getPublicationMock).toHaveBeenCalledTimes(1);
  });

  it('shows not found for a UUID product ref without fetching', async () => {
    renderDetail({ productRef: '8f1c2b7a-3d4e-5f60-7a8b-9c0d1e2f3a4b' });

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Publicación no encontrada' }),
    ).toBeInTheDocument();
    expect(getPublicationMock).not.toHaveBeenCalled();
  });
  it('returns to the previous catalog route after adding to the cart', async () => {
    const user = userEvent.setup();
    getPublicationMock.mockResolvedValue(buildPublication());
    getPublicShopMock.mockResolvedValue(shop);

    renderDetail({
      state: { from: { shopSlug: null, name: 'mesa', page: 2, size: 48 } },
    });

    await screen.findByRole('heading', { level: 1, name: 'Zapatillas urbanas' });
    await user.click(screen.getByRole('button', { name: 'Agregar al carrito' }));

    await waitFor(() =>
      expect(screen.getByTestId('location')).toHaveTextContent('/?name=mesa&page=2&size=48'),
    );
  });

});
