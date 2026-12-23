import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderWithCart } from '../../../../../test/render-with-cart';
import type { PublicShop } from '../../../api/account/types';
import type { Publication } from '../../../api/catalog/types';
import type { CatalogLocation } from '../../../lib/catalog-location/catalog-location';
import { ProductGrid } from './ProductGrid';

const catalogFrom: CatalogLocation = {
  shopSlug: null,
  name: 'silla',
  page: 3,
  size: 12,
};

const shopFixture: PublicShop = {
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

function buildProducts(count: number): Publication[] {
  return Array.from({ length: count }, (_value, index) => ({
    id: `product-${String(index + 1)}`,
    slug: `product-${String(index + 1)}-slug`,
    publicId: `pub-product-${String(index + 1)}`,
    name: `Producto ${String(index + 1)}`,
    price: 1000 + index,
    currency: 'ARS',
    stock: 2,
    category: null,
    images: [],
  }));
}

function LocationProbe() {
  const location = useLocation();

  return (
    <p data-testid="destination">
      {`${location.pathname}${location.search}|${JSON.stringify(location.state)}`}
    </p>
  );
}

function renderGrid(
  products: Publication[],
  size = 24,
  from: CatalogLocation = catalogFrom,
  columns?: number,
  shop: PublicShop | null = null,
) {
  return renderWithCart(
    <Routes>
      <Route
        path="/"
        element={
          <ProductGrid
            products={products}
            size={size}
            from={from}
            columns={columns}
            shop={shop}
          />
        }
      />
      <Route path="/publication/:productRef" element={<LocationProbe />} />
      <Route path="/shop/:shopSlug/publication/:productRef" element={<LocationProbe />} />
    </Routes>,
    { initialEntries: ['/'] },
  );
}

describe('ProductGrid', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('quick adds a product with the received shop and no network', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.spyOn(globalThis, 'fetch');
    renderGrid(buildProducts(1), 24, catalogFrom, undefined, shopFixture);

    await user.click(
      screen.getByRole('button', { name: 'Agregar Producto 1 al carrito' }),
    );

    expect(await screen.findByText('Producto agregado al carrito')).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it('renders one semantic list item per product', () => {
    renderGrid(buildProducts(3));

    const list = screen.getByRole('list');

    expect(within(list).getAllByRole('listitem')).toHaveLength(3);
    expect(within(list).getAllByRole('article')).toHaveLength(3);
    expect(screen.getByRole('heading', { name: 'Producto 2' })).toBeInTheDocument();
  });

  it('renders at most the requested page size', () => {
    renderGrid(buildProducts(30));

    expect(screen.getAllByRole('listitem')).toHaveLength(24);
    expect(screen.getByRole('heading', { name: 'Producto 24' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Producto 25' })).not.toBeInTheDocument();
  });

  it('renders every product when the page size covers them', () => {
    renderGrid(buildProducts(6), 100);

    expect(screen.getAllByRole('listitem')).toHaveLength(6);
  });

  it('renders an empty list without crashing', () => {
    renderGrid([]);

    expect(screen.getByRole('list')).toBeEmptyDOMElement();
  });

  it('propagates the catalog context to each card link', async () => {
    const user = userEvent.setup();
    renderGrid(buildProducts(2));

    expect(screen.getAllByRole('link', { name: /Ver Producto/ })).toHaveLength(2);

    await user.click(screen.getByRole('link', { name: 'Ver Producto 1' }));

    expect(screen.getByTestId('destination')).toHaveTextContent(
      '/publication/product-1-slug-pub-product-1|{"from":{"shopSlug":null,"name":"silla","page":3,"size":12}}',
    );
  });

  it('uses the requested column count inside a category section', () => {
    renderGrid(buildProducts(3), 24, catalogFrom, 3);

    const list = screen.getByRole('list');

    expect(list.style.gridTemplateColumns).toBe('repeat(3, calc(100% / 3 - 13.3333px))');
    expect(list.style.justifyContent).toBe('space-between');
    expect(within(list).getAllByRole('listitem')).toHaveLength(3);
  });

  it('propagates the shop scope inside the from context', async () => {
    const user = userEvent.setup();
    const shopFrom: CatalogLocation = {
      shopSlug: 'seller-1',
      name: 'mesa',
      page: 1,
      size: 24,
    };

    renderGrid(buildProducts(1), 24, shopFrom);
    await user.click(screen.getByRole('link', { name: 'Ver Producto 1' }));

    expect(screen.getByTestId('destination')).toHaveTextContent(
      '"from":{"shopSlug":"seller-1","name":"mesa","page":1,"size":24}',
    );
  });
});
