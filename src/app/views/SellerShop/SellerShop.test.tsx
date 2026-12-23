import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useMemo, useState } from 'react';
import { Outlet, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithCart } from '../../../test/render-with-cart';
import { getPublicShopBySlug } from '../../shared/api/account/get-public-shop-by-slug/get-public-shop-by-slug';
import type { PublicShop } from '../../shared/api/account/types';
import { getPublications } from '../../shared/api/catalog/get-publications/get-publications';
import type { PublicationsResponse } from '../../shared/api/catalog/types';
import { useCart } from '../../shared/components/Cart/hooks/use-cart/use-cart';
import type { LayoutOutletContext, ShopChrome } from '../../shared/config/shop-chrome';
import { ShopScope } from '../ShopScope/ShopScope';
import { SellerShop } from './SellerShop';

vi.mock('../../shared/api/account/get-public-shop-by-slug/get-public-shop-by-slug');
vi.mock('../../shared/api/catalog/get-publications/get-publications');

const getPublicShopMock = vi.mocked(getPublicShopBySlug);
const getPublicationsMock = vi.mocked(getPublications);

const shop: PublicShop = {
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

function catalogPage(overrides: Partial<PublicationsResponse> = {}): PublicationsResponse {
  return {
    items: [
      {
        id: 'product-1',
        slug: 'product-1-slug',
        publicId: 'pub-product-1',
        name: 'Mesa ratona',
        price: 45999.5,
        currency: 'ARS',
        stock: 3,
        category: null,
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

function categorizedItems() {
  return [
    {
      id: 'product-zapatillas',
      slug: 'product-zapatillas-slug',
      publicId: 'pub-product-zapatillas',
      name: 'Zapatillas urbanas',
      price: 45999.5,
      currency: 'ARS',
      stock: 3,
      category: { id: 'cat-calzado', name: 'Calzado' },
      images: [],
    },
    {
      id: 'product-bufanda',
      slug: 'product-bufanda-slug',
      publicId: 'pub-product-bufanda',
      name: 'Bufanda',
      price: 8999,
      currency: 'ARS',
      stock: 2,
      category: { id: 'cat-accesorios', name: 'Accesorios' },
      images: [],
    },
  ];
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

function CartProbe() {
  const { carts } = useCart();

  return <p data-testid="cart-probe">{JSON.stringify(carts)}</p>;
}

function renderShop(initialEntry = '/shop/bazar-del-sur-b7k2m9') {
  return renderWithCart(
    <>
      <Routes>
        <Route element={<ChromeHost />}>
          <Route path="/shop/:shopSlug" element={<ShopScope />}>
            <Route index element={<SellerShop />} />
          </Route>
          <Route path="/" element={<p>Catálogo global</p>} />
        </Route>
      </Routes>
      <CartProbe />
    </>,
    { initialEntries: [initialEntry] },
  );
}

describe('SellerShop', () => {
  beforeEach(() => {
    localStorage.clear();
    getPublicShopMock.mockReset();
    getPublicationsMock.mockReset();
    getPublicationsMock.mockResolvedValue(catalogPage());
  });

  it('quick adds a shop product without network calls', async () => {
    const user = userEvent.setup();
    getPublicShopMock.mockResolvedValue(shop);
    const fetchMock = vi.spyOn(globalThis, 'fetch');
    renderShop();

    await screen.findByRole('heading', { name: 'Mesa ratona' });
    await user.click(
      screen.getByRole('button', { name: 'Agregar Mesa ratona al carrito' }),
    );

    await waitFor(() =>
      expect(screen.getByTestId('cart-probe')).toHaveTextContent(
        '"sellerAccountId":"seller-1"',
      ),
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('shows the shop loading state while keeping the default brand', () => {
    getPublicShopMock.mockImplementation(() => new Promise(() => undefined));

    renderShop();

    expect(screen.getByRole('status')).toHaveTextContent('Cargando tienda…');
    expect(screen.getByTestId('brand')).toHaveTextContent('Friendly E-Shop');
    expect(screen.queryByRole('button', { name: 'Sin categoria' })).not.toBeInTheDocument();
  });

  it('shows the shop name as brand and renders the shop grid with its description', async () => {
    getPublicShopMock.mockResolvedValue(shop);

    renderShop('/shop/bazar-del-sur-b7k2m9?name=mesa');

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
    expect(screen.queryByRole('button', { name: 'Sin categoria' })).not.toBeInTheDocument();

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

  it('groups the shop products by category and omits Sin categoria when all are categorized', async () => {
    getPublicShopMock.mockResolvedValue(shop);
    getPublicationsMock.mockResolvedValue(
      catalogPage({ items: categorizedItems(), totalItems: 2, totalPages: 1 }),
    );

    renderShop();

    expect(await screen.findByRole('button', { name: 'Accesorios' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    expect(screen.getByRole('button', { name: 'Calzado' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    expect(screen.queryByRole('button', { name: 'Sin categoria' })).not.toBeInTheDocument();
  });

  it('shows Sin categoria only when the current page has uncategorized products', async () => {
    getPublicShopMock.mockResolvedValue(shop);
    getPublicationsMock.mockResolvedValue(
      catalogPage({
        items: [...categorizedItems(), ...catalogPage().items],
        totalItems: 3,
        totalPages: 1,
      }),
    );

    renderShop();

    expect(await screen.findByRole('button', { name: 'Sin categoria' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    expect(screen.getByRole('button', { name: 'Calzado' })).toBeInTheDocument();
  });

  it('keeps grouping the shop results when searching inside the shop', async () => {
    getPublicShopMock.mockResolvedValue(shop);
    getPublicationsMock.mockResolvedValue(
      catalogPage({ items: categorizedItems(), totalItems: 2, totalPages: 1 }),
    );

    renderShop('/shop/bazar-del-sur-b7k2m9?name=zapatillas');

    expect(await screen.findByRole('button', { name: 'Calzado' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Accesorios' })).toBeInTheDocument();
    expect(getPublicationsMock.mock.calls.at(-1)?.[0]).toMatchObject({
      sellerAccountId: 'seller-1',
      name: 'zapatillas',
    });
  });

  it('does not render groups while the shop catalog is loading, fails or is empty', async () => {
    getPublicShopMock.mockResolvedValue(shop);

    getPublicationsMock.mockImplementationOnce(() => new Promise(() => undefined));

    const loadingView = renderShop('/shop/bazar-del-sur-b7k2m9');

    expect(await screen.findByText('Cargando productos…')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Sin categoria' })).not.toBeInTheDocument();
    loadingView.unmount();

    getPublicationsMock.mockRejectedValueOnce(new Error('network down'));

    const errorView = renderShop('/shop/bazar-del-sur-b7k2m9');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No pudimos cargar los productos. Revisá tu conexión e intentá de nuevo.',
    );
    expect(screen.queryByRole('button', { name: 'Sin categoria' })).not.toBeInTheDocument();
    errorView.unmount();

    getPublicationsMock.mockResolvedValueOnce(
      catalogPage({ items: [], totalItems: 0, totalPages: 0 }),
    );

    renderShop('/shop/bazar-del-sur-b7k2m9');

    expect(
      await screen.findByText('Esta tienda todavía no tiene productos disponibles.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Sin categoria' })).not.toBeInTheDocument();
  });
});
