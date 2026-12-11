import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useMemo, useState } from 'react';
import { MemoryRouter, Outlet, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getPublicShop } from '../../shared/api/account/get-public-shop/get-public-shop';
import type { PublicShop } from '../../shared/api/account/types';
import { getPublications } from '../../shared/api/catalog/get-publications/get-publications';
import type { PublicationsResponse } from '../../shared/api/catalog/types';
import type { LayoutOutletContext, ShopChrome } from '../../shared/config/shop-chrome';
import { ShopScope } from '../ShopScope/ShopScope';
import { SellerShop } from './SellerShop';

vi.mock('../../shared/api/account/get-public-shop/get-public-shop');
vi.mock('../../shared/api/catalog/get-publications/get-publications');

const getPublicShopMock = vi.mocked(getPublicShop);
const getPublicationsMock = vi.mocked(getPublications);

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

function catalogPage(overrides: Partial<PublicationsResponse> = {}): PublicationsResponse {
  return {
    items: [
      {
        id: 'product-1',
        name: 'Mesa ratona',
        price: 45999.5,
        currency: 'ARS',
        stock: 3,
        images: [],
      },
    ],
    page: 1,
    size: 24,
    totalItems: 1,
    totalPages: 1,
    ...overrides,
  };
}

function ChromeHost() {
  const [chrome, setChrome] = useState<ShopChrome>({ shop: null, themeEnabled: true });
  const context = useMemo<LayoutOutletContext>(() => ({ setShopChrome: setChrome }), []);

  return (
    <>
      <p data-testid="brand">{chrome.shop?.name ?? 'Friendly E-Shop'}</p>
      <Outlet context={context} />
    </>
  );
}

function renderShop(initialEntry = '/shop/seller-1') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route element={<ChromeHost />}>
          <Route path="/shop/:sellerAccountId" element={<ShopScope />}>
            <Route index element={<SellerShop />} />
          </Route>
          <Route path="/" element={<p>Catálogo global</p>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

describe('SellerShop', () => {
  beforeEach(() => {
    getPublicShopMock.mockReset();
    getPublicationsMock.mockReset();
    getPublicationsMock.mockResolvedValue(catalogPage());
  });

  it('shows the shop loading state while keeping the default brand', () => {
    getPublicShopMock.mockImplementation(() => new Promise(() => undefined));

    renderShop();

    expect(screen.getByRole('status')).toHaveTextContent('Cargando tienda…');
    expect(screen.getByTestId('brand')).toHaveTextContent('Friendly E-Shop');
  });

  it('shows the shop name as brand and renders the shop grid with its description', async () => {
    getPublicShopMock.mockResolvedValue(shop);

    renderShop('/shop/seller-1?name=mesa');

    expect(await screen.findByText('Bazar del Sur')).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Mesa ratona' })).toBeInTheDocument();
    expect(getPublicationsMock.mock.calls.at(-1)?.[0]).toMatchObject({
      sellerAccountId: 'seller-1',
      name: 'mesa',
    });
    expect(screen.getByRole('contentinfo')).toHaveTextContent('Artículos para el hogar.');
  });

  it('does not render the description footer when the shop has no description', async () => {
    getPublicShopMock.mockResolvedValue({ ...shop, description: null });

    renderShop();

    expect(await screen.findByRole('heading', { name: 'Mesa ratona' })).toBeInTheDocument();
    expect(screen.queryByRole('contentinfo')).not.toBeInTheDocument();
  });

  it('keeps the page with an error and retries without redirecting', async () => {
    const user = userEvent.setup();
    getPublicShopMock
      .mockRejectedValueOnce(new Error('network down'))
      .mockResolvedValueOnce(shop);

    renderShop();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No pudimos cargar la tienda. Revisá tu conexión e intentá de nuevo.',
    );
    expect(screen.queryByText('Catálogo global')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(await screen.findByText('Bazar del Sur')).toBeInTheDocument();
    expect(getPublicShopMock).toHaveBeenCalledTimes(2);
  });

  it('redirects to the global catalog when the shop does not exist', async () => {
    getPublicShopMock.mockResolvedValue(null);

    renderShop();

    expect(await screen.findByText('Catálogo global')).toBeInTheDocument();
    await waitFor(() => expect(getPublicationsMock).not.toHaveBeenCalled());
  });
});
