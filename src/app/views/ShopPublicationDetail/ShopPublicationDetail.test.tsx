import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useMemo } from 'react';
import { MemoryRouter, Outlet, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PublicShop } from '../../shared/api/account/types';
import { getPublication } from '../../shared/api/catalog/get-publication/get-publication';
import type { PublicationDetail as PublicationDetailData } from '../../shared/api/catalog/types';
import type { ShopOutletContext, ShopState } from '../../shared/config/shop-chrome';
import { ShopPublicationDetail } from './ShopPublicationDetail';

vi.mock('../../shared/api/catalog/get-publication/get-publication');

const getPublicationMock = vi.mocked(getPublication);

const shop: PublicShop = {
  name: 'Bazar del Sur',
  description: 'Artículos para el hogar.',
  headerBackground: '#f8f6f3',
  headerBorder: '#3f3a35',
  primary: '#5b544e',
  accent: '#bd7228',
  componentBorder: '#d9d3cd',
  logo: null,
};

const successShopState: ShopState = { status: 'success', shop };
const loadingShopState: ShopState = { status: 'loading', shop: null };
const errorShopState: ShopState = {
  status: 'error',
  shop: null,
  error: new Error('account down'),
};

function buildPublication(overrides: Partial<PublicationDetailData> = {}): PublicationDetailData {
  return {
    id: 'product-1',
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

type ShopContextHostProps = {
  shopState: ShopState;
  retryShop?: () => void;
  setThemeEnabled?: (enabled: boolean) => void;
};

function ShopContextHost({
  shopState,
  retryShop = () => undefined,
  setThemeEnabled = () => undefined,
}: ShopContextHostProps) {
  const context = useMemo<ShopOutletContext>(
    () => ({ state: shopState, retry: retryShop, setThemeEnabled }),
    [shopState, retryShop, setThemeEnabled],
  );

  return <Outlet context={context} />;
}

type RenderDetailOptions = {
  sellerAccountId?: string;
  id?: string;
  state?: unknown;
  shopState?: ShopState;
  retryShop?: () => void;
  setThemeEnabled?: (enabled: boolean) => void;
};

function renderDetail({
  sellerAccountId = 'seller-1',
  id = 'product-1',
  state,
  shopState = successShopState,
  retryShop,
  setThemeEnabled,
}: RenderDetailOptions = {}) {
  return render(
    <MemoryRouter
      initialEntries={[{ pathname: `/shop/${sellerAccountId}/publication/${id}`, state }]}
    >
      <Routes>
        <Route path="/" element={<p>Catálogo global</p>} />
        <Route
          path="shop/:sellerAccountId"
          element={
            <ShopContextHost
              shopState={shopState}
              retryShop={retryShop}
              setThemeEnabled={setThemeEnabled}
            />
          }
        >
          <Route index element={<p>Catálogo tienda</p>} />
          <Route path="publication/:id" element={<ShopPublicationDetail />} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

function backLink(): HTMLElement {
  return screen.getByRole('link', { name: 'Volver al catálogo' });
}

describe('ShopPublicationDetail', () => {
  beforeEach(() => {
    getPublicationMock.mockReset();
  });

  it('shows the loading state with the back link available', () => {
    getPublicationMock.mockImplementation(() => new Promise(() => undefined));

    renderDetail({ shopState: loadingShopState });

    expect(screen.getByRole('status')).toHaveTextContent('Cargando publicación…');
    expect(backLink()).toHaveAttribute('href', '/shop/seller-1');
  });

  it('shows the not found state for a missing publication', async () => {
    getPublicationMock.mockResolvedValue(null);

    renderDetail();

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Publicación no encontrada' }),
    ).toBeInTheDocument();
    expect(backLink()).toHaveAttribute('href', '/shop/seller-1');
  });

  it('retries the publication after an error', async () => {
    const user = userEvent.setup();
    getPublicationMock
      .mockRejectedValueOnce(new Error('network down'))
      .mockResolvedValueOnce(buildPublication());

    renderDetail();

    expect(await screen.findByRole('alert')).toHaveTextContent('No pudimos cargar la publicación');

    await user.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Zapatillas urbanas' }),
    ).toBeInTheDocument();
    expect(getPublicationMock).toHaveBeenCalledTimes(2);
  });

  it('renders the publication content with the shop from the scope', async () => {
    getPublicationMock.mockResolvedValue(buildPublication());

    renderDetail();

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Zapatillas urbanas' }),
    ).toBeInTheDocument();
    expect(screen.getByText(/\$\s45\.999,50/)).toBeInTheDocument();
    expect(await screen.findByRole('heading', { level: 2, name: 'Tienda' })).toBeInTheDocument();
    expect(screen.getByText('Bazar del Sur')).toBeInTheDocument();
    expect(screen.queryByText('Artículos para el hogar.')).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/Categoría/)).not.toBeInTheDocument();
  });

  it('renders the category pill with the same text and appearance as the global detail', async () => {
    getPublicationMock.mockResolvedValue(
      buildPublication({ category: { id: 'cat-1', name: 'Calzado' } }),
    );

    renderDetail();

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Zapatillas urbanas' }),
    ).toBeInTheDocument();
    const pill = screen.getByLabelText('Categoría: Calzado');

    expect(pill).toHaveTextContent('Calzado');
    expect(pill).toHaveClass(
      'max-w-full',
      'min-w-0',
      'whitespace-normal',
      'break-words',
      'rounded-full',
      'bg-muted',
    );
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

  it('treats a publication from another seller as not found and suppresses the theme', async () => {
    const setThemeEnabled = vi.fn();
    getPublicationMock.mockResolvedValue(
      buildPublication({
        sellerAccountId: 'seller-2',
        category: { id: 'cat-1', name: 'Calzado' },
      }),
    );

    renderDetail({ setThemeEnabled });

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Publicación no encontrada' }),
    ).toBeInTheDocument();
    expect(screen.queryByText('Bazar del Sur')).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 2, name: 'Tienda' })).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/Categoría/)).not.toBeInTheDocument();
    await waitFor(() => expect(setThemeEnabled).toHaveBeenLastCalledWith(false));
    expect(backLink()).toHaveAttribute('href', '/shop/seller-1');
  });

  it('re-enables the theme when a mismatched detail unmounts', async () => {
    const setThemeEnabled = vi.fn();
    getPublicationMock.mockResolvedValue(buildPublication({ sellerAccountId: 'seller-2' }));

    const { unmount } = renderDetail({ setThemeEnabled });

    await screen.findByRole('heading', { level: 1, name: 'Publicación no encontrada' });
    await waitFor(() => expect(setThemeEnabled).toHaveBeenLastCalledWith(false));

    unmount();

    expect(setThemeEnabled).toHaveBeenLastCalledWith(true);
  });

  it('keeps the return context when it came from the shop catalog', async () => {
    getPublicationMock.mockResolvedValue(buildPublication());

    renderDetail({
      state: { from: { sellerAccountId: 'seller-1', name: 'mesa', page: 2, size: 48 } },
    });

    await screen.findByRole('heading', { level: 1, name: 'Zapatillas urbanas' });

    expect(backLink()).toHaveAttribute('href', '/shop/seller-1?name=mesa&page=2&size=48');
  });

  it('falls back to the default shop catalog without history', async () => {
    getPublicationMock.mockResolvedValue(buildPublication());

    renderDetail();

    await screen.findByRole('heading', { level: 1, name: 'Zapatillas urbanas' });

    expect(backLink()).toHaveAttribute('href', '/shop/seller-1');
  });

  it('stays operational and offers the shop retry when the shop read fails', async () => {
    const user = userEvent.setup();
    const retryShop = vi.fn();
    getPublicationMock.mockResolvedValue(buildPublication());

    renderDetail({ shopState: errorShopState, retryShop });

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Zapatillas urbanas' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 2, name: 'Tienda' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Reintentar tienda' }));

    expect(retryShop).toHaveBeenCalledTimes(1);
  });
});
