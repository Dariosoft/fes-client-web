import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useLocation } from 'react-router-dom';
import { renderWithCart } from '../../../../test/render-with-cart';
import type { PublicShop } from '../../api/account/types';
import { getPublications } from '../../api/catalog/get-publications/get-publications';
import type { Publication, PublicationsResponse } from '../../api/catalog/types';
import { CatalogResults } from './CatalogResults';

vi.mock('../../api/catalog/get-publications/get-publications');

const getPublicationsMock = vi.mocked(getPublications);

const emptyCatalog = {
  title: 'Todavía no hay productos publicados.',
  hint: 'Volvé pronto: la tienda está preparando su surtido.',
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
    stock: 3,
    category: null,
    images: [],
  }));
}

const categorizedProducts: Publication[] = [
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
  {
    id: 'product-billetera',
    slug: 'product-billetera-slug',
    publicId: 'pub-product-billetera',
    name: 'Billetera',
    price: 18999,
    currency: 'ARS',
    stock: null,
    category: null,
    images: [],
  },
];

function catalogPage(overrides: Partial<PublicationsResponse> = {}): PublicationsResponse {
  return {
    items: buildProducts(24),
    page: 1,
    size: 24,
    totalItems: 48,
    totalPages: 2,
    ...overrides,
  };
}

function LocationProbe() {
  const location = useLocation();

  return <p data-testid="location">{`${location.pathname}${location.search}`}</p>;
}

function StateProbe() {
  const location = useLocation();

  return <p data-testid="state">{JSON.stringify(location.state ?? null)}</p>;
}

function renderResults(
  initialEntry = '/',
  sellerAccountId?: string,
  shopSlug?: string,
  shop: PublicShop | null = null,
) {
  return renderWithCart(
    <>
      <CatalogResults
        sellerAccountId={sellerAccountId}
        shopSlug={shopSlug}
        shop={shop}
        emptyCatalog={emptyCatalog}
      />
      <LocationProbe />
      <StateProbe />
    </>,
    { initialEntries: [initialEntry] },
  );
}

function currentLocation(): string {
  return screen.getByTestId('location').textContent ?? '';
}

describe('CatalogResults', () => {
  beforeEach(() => {
    localStorage.clear();
    getPublicationsMock.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('quick adds a shop product with the received shop and no network', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.spyOn(globalThis, 'fetch');
    getPublicationsMock.mockResolvedValue(
      catalogPage({ items: buildProducts(1), totalItems: 1, totalPages: 1 }),
    );

    renderResults('/', 'seller-1', 'bazar-del-sur-b7k2m9', shopFixture);
    await screen.findByRole('heading', { name: 'Producto 1' });

    await user.click(
      screen.getByRole('button', { name: 'Agregar Producto 1 al carrito' }),
    );

    expect(await screen.findByText('Producto agregado al carrito')).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('shows the loading skeletons while the catalog resolves', () => {
    getPublicationsMock.mockImplementation(() => new Promise(() => undefined));

    renderResults();

    expect(screen.getByRole('status')).toHaveTextContent('Cargando productos…');
  });

  it('renders the products of the current page', async () => {
    getPublicationsMock.mockResolvedValue(catalogPage());

    renderResults();

    expect(await screen.findByRole('heading', { name: 'Producto 1' })).toBeInTheDocument();
    expect(screen.getAllByRole('article')).toHaveLength(24);
    expect(screen.getByText('Página 1 de 2')).toBeInTheDocument();
  });

  it('shows the error state and retries', async () => {
    const user = userEvent.setup();
    getPublicationsMock.mockRejectedValueOnce(new Error('network down')).mockResolvedValueOnce(
      catalogPage(),
    );

    renderResults();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No pudimos cargar los productos. Revisá tu conexión e intentá de nuevo.',
    );

    await user.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(await screen.findByRole('heading', { name: 'Producto 1' })).toBeInTheDocument();
    expect(getPublicationsMock).toHaveBeenCalledTimes(2);
  });

  it('shows the empty catalog copy when there is no search term', async () => {
    getPublicationsMock.mockResolvedValue(
      catalogPage({ items: [], totalItems: 0, totalPages: 0 }),
    );

    renderResults();

    expect(await screen.findByText(emptyCatalog.title)).toBeInTheDocument();
    expect(screen.getByText(emptyCatalog.hint)).toBeInTheDocument();
  });

  it('shows the empty search copy when there is a search term', async () => {
    getPublicationsMock.mockResolvedValue(
      catalogPage({ items: [], totalItems: 0, totalPages: 0 }),
    );

    renderResults('/?name=inexistente');

    expect(
      await screen.findByText('No encontramos productos para “inexistente”.'),
    ).toBeInTheDocument();
    expect(screen.getByText('Probá con otro nombre o revisá la ortografía.')).toBeInTheDocument();
  });

  it('keeps the search term and page size when changing the page', async () => {
    const user = userEvent.setup();
    getPublicationsMock.mockImplementation(({ page }) =>
      Promise.resolve(catalogPage({ page, totalItems: 48, totalPages: 2 })),
    );

    renderResults('/?name=mesa&size=24');
    await screen.findByRole('heading', { name: 'Producto 1' });

    await user.click(screen.getByRole('button', { name: 'Página 2' }));

    await waitFor(() => expect(currentLocation()).toBe('/?name=mesa&page=2'));
    expect(getPublicationsMock.mock.calls.at(-1)?.[0]).toMatchObject({
      name: 'mesa',
      page: 2,
      size: 24,
    });
  });

  it('reloads from page 1 and keeps the term when changing the page size', async () => {
    const user = userEvent.setup();
    getPublicationsMock.mockImplementation(({ page, size }) =>
      Promise.resolve(catalogPage({ page, size, totalItems: 48, totalPages: 4 })),
    );

    renderResults('/?name=mesa&page=2');
    await screen.findByRole('heading', { name: 'Producto 1' });

    await user.click(screen.getByRole('button', { name: 'Productos por página 24' }));
    await user.click(screen.getByRole('option', { name: '48' }));

    await waitFor(() => expect(currentLocation()).toBe('/?name=mesa&page=1&size=48'));
    expect(getPublicationsMock.mock.calls.at(-1)?.[0]).toMatchObject({
      name: 'mesa',
      page: 1,
      size: 48,
    });
  });

  it('canonicalizes an invalid page to page 1', async () => {
    getPublicationsMock.mockResolvedValue(catalogPage());

    renderResults('/?name=mesa&page=abc');

    await waitFor(() => expect(currentLocation()).toBe('/?name=mesa&page=1'));
  });

  it('forwards the seller account id to the publications request', async () => {
    getPublicationsMock.mockResolvedValue(catalogPage());

    renderResults('/', 'seller-1');

    await screen.findByRole('heading', { name: 'Producto 1' });
    expect(getPublicationsMock.mock.calls.at(-1)?.[0]).toMatchObject({
      sellerAccountId: 'seller-1',
    });
  });

  it('builds the from context with the shop scope and the current search', async () => {
    const user = userEvent.setup();
    getPublicationsMock.mockResolvedValue(catalogPage());

    renderResults('/?name=mesa&page=2&size=48', 'seller-1', 'bazar-del-sur-b7k2m9');
    await screen.findByRole('heading', { name: 'Producto 1' });

    await user.click(screen.getAllByRole('link', { name: /Ver Producto/ })[0]);

    expect(currentLocation()).toBe(
      '/shop/bazar-del-sur-b7k2m9/publication/product-1-slug-pub-product-1',
    );
    expect(screen.getByTestId('state')).toHaveTextContent(
      '"from":{"shopSlug":"bazar-del-sur-b7k2m9","name":"mesa","page":2,"size":48}',
    );
  });

  it('builds the global from context with a null shop scope', async () => {
    const user = userEvent.setup();
    getPublicationsMock.mockResolvedValue(catalogPage());

    renderResults('/?name=mesa&page=1&size=24');
    await screen.findByRole('heading', { name: 'Producto 1' });

    await user.click(screen.getAllByRole('link', { name: /Ver Producto/ })[0]);

    expect(currentLocation()).toBe('/publication/product-1-slug-pub-product-1');
    expect(screen.getByTestId('state')).toHaveTextContent(
      '"from":{"shopSlug":null,"name":"mesa","page":1,"size":24}',
    );
  });

  it('groups products by category when the catalog belongs to a shop', async () => {
    getPublicationsMock.mockResolvedValue(
      catalogPage({ items: categorizedProducts, totalItems: 3, totalPages: 1 }),
    );

    renderResults('/shop/seller-1', 'seller-1');

    expect(await screen.findByRole('button', { name: 'Accesorios' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    expect(screen.getByRole('button', { name: 'Calzado' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    expect(screen.getByRole('button', { name: 'Sin categoria' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    expect(screen.getByRole('heading', { name: 'Bufanda' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Zapatillas urbanas' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Billetera' })).toBeInTheDocument();
  });

  it('renders a flat grid in a shop when all products are uncategorized', async () => {
    getPublicationsMock.mockResolvedValue(
      catalogPage({ items: buildProducts(2), totalItems: 2, totalPages: 1 }),
    );

    renderResults('/shop/seller-1', 'seller-1');

    expect(await screen.findByRole('heading', { name: 'Producto 1' })).toBeInTheDocument();
    expect(screen.getAllByRole('article')).toHaveLength(2);
    expect(screen.queryByRole('button', { name: 'Sin categoria' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Producto 1' })).not.toBeInTheDocument();
  });

  it('keeps the Sin categoria group on a shop page with only uncategorized items when the shop has categories', async () => {
    getPublicationsMock.mockResolvedValue(
      catalogPage({
        items: buildProducts(2),
        totalItems: 2,
        totalPages: 1,
        hasCategories: true,
      }),
    );

    renderResults('/shop/seller-1', 'seller-1');

    expect(await screen.findByRole('button', { name: 'Sin categoria' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    expect(screen.getAllByRole('article')).toHaveLength(2);
  });

  it('renders a flat grid without groups when there is no seller account', async () => {
    getPublicationsMock.mockResolvedValue(
      catalogPage({ items: categorizedProducts, totalItems: 3, totalPages: 1 }),
    );

    renderResults();

    expect(await screen.findByRole('heading', { name: 'Zapatillas urbanas' })).toBeInTheDocument();
    expect(screen.getAllByRole('article')).toHaveLength(3);
    expect(screen.queryByRole('button', { name: 'Calzado' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Accesorios' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Sin categoria' })).not.toBeInTheDocument();
  });

  it('keeps grouping the current page when searching inside a shop', async () => {
    getPublicationsMock.mockResolvedValue(
      catalogPage({ items: categorizedProducts, totalItems: 3, totalPages: 1 }),
    );

    renderResults('/shop/seller-1?name=zapatillas', 'seller-1');

    expect(await screen.findByRole('button', { name: 'Calzado' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sin categoria' })).toBeInTheDocument();
    expect(getPublicationsMock.mock.calls.at(-1)?.[0]).toMatchObject({
      sellerAccountId: 'seller-1',
      name: 'zapatillas',
    });
  });

  it('does not render groups while loading a shop catalog', () => {
    getPublicationsMock.mockImplementation(() => new Promise(() => undefined));

    renderResults('/shop/seller-1', 'seller-1');

    expect(screen.queryByRole('button', { name: 'Sin categoria' })).not.toBeInTheDocument();
    expect(screen.queryByRole('region')).not.toBeInTheDocument();
  });

  it('does not render groups when the shop catalog fails', async () => {
    getPublicationsMock.mockRejectedValue(new Error('network down'));

    renderResults('/shop/seller-1', 'seller-1');

    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Sin categoria' })).not.toBeInTheDocument();
    expect(screen.queryByRole('region')).not.toBeInTheDocument();
  });

  it('does not render groups when the shop catalog is empty', async () => {
    getPublicationsMock.mockResolvedValue(
      catalogPage({ items: [], totalItems: 0, totalPages: 0 }),
    );

    renderResults('/shop/seller-1', 'seller-1');

    expect(await screen.findByText(emptyCatalog.title)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Sin categoria' })).not.toBeInTheDocument();
    expect(screen.queryByRole('region')).not.toBeInTheDocument();
  });

  it('keeps grouped pagination and page size changes using the API total pages', async () => {
    const user = userEvent.setup();
    getPublicationsMock.mockImplementation(({ page, size }) =>
      Promise.resolve(
        catalogPage({
          page,
          size,
          items: categorizedProducts,
          totalItems: 3,
          totalPages: 2,
        }),
      ),
    );

    renderResults('/shop/seller-1?page=1&size=24', 'seller-1');
    await screen.findByRole('button', { name: 'Calzado' });
    expect(screen.getByText('Página 1 de 2')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Página 2' }));

    await waitFor(() => expect(currentLocation()).toBe('/shop/seller-1?page=2'));
    expect(getPublicationsMock.mock.calls.at(-1)?.[0]).toMatchObject({
      sellerAccountId: 'seller-1',
      page: 2,
      size: 24,
    });
    expect(screen.getByRole('button', { name: 'Accesorios' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Productos por página 24' }));
    await user.click(screen.getByRole('option', { name: '48' }));

    await waitFor(() => expect(currentLocation()).toBe('/shop/seller-1?page=1&size=48'));
    expect(getPublicationsMock.mock.calls.at(-1)?.[0]).toMatchObject({
      sellerAccountId: 'seller-1',
      page: 1,
      size: 48,
    });
  });
});
