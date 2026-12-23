import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes, useLocation, useParams } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { PublicShop } from '../../../api/account/types';
import type { Publication } from '../../../api/catalog/types';
import { renderWithCart } from '../../../../../test/render-with-cart';
import { useCart } from '../../Cart/hooks/use-cart/use-cart';
import type { CatalogLocation } from '../../../lib/catalog-location/catalog-location';
import { ProductCard } from './ProductCard';

const catalogFrom: CatalogLocation = {
  shopSlug: null,
  name: 'mesa',
  page: 2,
  size: 48,
};

function buildProduct(overrides: Partial<Publication> = {}): Publication {
  return {
    id: 'product-1',
    slug: 'product-1-slug',
    publicId: 'pub-product-1',
    name: 'Zapatillas urbanas',
    price: 45999.5,
    currency: 'ARS',
    stock: 7,
    category: null,
    images: [{ id: 'image-1', url: 'https://cdn.friendly-e-shop.test/zapatillas.webp' }],
    ...overrides,
  };
}

function LocationProbe() {
  const location = useLocation();

  return <p data-testid="location">{`${location.pathname}${location.search}`}</p>;
}

function DestinationProbe() {
  const location = useLocation();
  const params = useParams();

  return (
    <p data-testid="destination">
      {`${location.pathname}|${String(params.productRef)}|${JSON.stringify(location.state)}`}
    </p>
  );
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

function CartProbe() {
  const { carts } = useCart();

  return <p data-testid="cart-probe">{JSON.stringify(carts)}</p>;
}

function renderCard(
  product: Publication = buildProduct(),
  from: CatalogLocation = catalogFrom,
  currentShop: PublicShop | null = null,
) {
  return renderWithCart(
    <>
      <Routes>
        <Route
          path="/"
          element={
            <>
              <ProductCard product={product} from={from} shop={currentShop} />
              <LocationProbe />
            </>
          }
        />
        <Route
          path="/publication/:productRef"
          element={
            <>
              <h1>Detalle</h1>
              <DestinationProbe />
            </>
          }
        />
        <Route
          path="/shop/:shopSlug/publication/:productRef"
          element={
            <>
              <h1>Detalle de tienda</h1>
              <DestinationProbe />
            </>
          }
        />
      </Routes>
      <CartProbe />
    </>,
  );
}

function nameText(card: HTMLElement): HTMLElement {
  const span = screen.getByRole('heading', { level: 2 }).querySelector('span');

  if (span === null) {
    throw new Error('Missing name span');
  }

  expect(card.contains(span)).toBe(true);

  return span;
}

function mockClippedName(): void {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({
    width: 300,
    height: 24,
  } as DOMRect);
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(150);
}

describe('ProductCard', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('shows the cover image, name, price and currency', () => {
    renderCard();

    const image = screen.getByRole('img', { name: 'Zapatillas urbanas' });

    expect(image).toHaveAttribute('src', 'https://cdn.friendly-e-shop.test/zapatillas.webp');
    expect(image).toHaveClass('object-contain');
    expect(screen.getByRole('heading', { name: 'Zapatillas urbanas' })).toBeInTheDocument();
    expect(screen.getByText(/\$\s45\.999,50/)).toBeInTheDocument();
  });

  it('formats USD prices with the US dollar symbol', () => {
    renderCard(buildProduct({ currency: 'USD', price: 1200 }));

    expect(screen.getByText(/US\$\s1\.200,00/)).toBeInTheDocument();
  });

  it('shows the missing image placeholder when the product has no images', () => {
    const { container } = renderCard(buildProduct({ images: [] }));

    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(screen.getByText('Sin imagen')).toBeInTheDocument();
    expect(container.querySelector('svg[aria-hidden="true"]')).not.toBeNull();
  });

  it('scrolls a clipped name while the card is hovered and returns it on leave', () => {
    mockClippedName();
    renderCard();

    const card = screen.getByRole('article');
    const span = nameText(card);

    expect(span.style.transform).toBe('translateX(0px)');

    fireEvent.mouseEnter(card);
    expect(span.style.transform).toBe('translateX(-150px)');

    fireEvent.mouseLeave(card);
    expect(span.style.transform).toBe('translateX(0px)');
  });

  it('does not move a name that fits on one line', () => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({
      width: 120,
      height: 24,
    } as DOMRect);
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(161);
    renderCard(buildProduct({ name: 'Mate' }));

    const card = screen.getByRole('article');
    const span = nameText(card);

    fireEvent.mouseEnter(card);
    expect(span.style.transform).toBe('translateX(0px)');
  });

  it('renders a focusable link with an accessible name that includes the product', () => {
    renderCard();

    const link = screen.getByRole('link', { name: 'Ver Zapatillas urbanas' });

    expect(link).toHaveAttribute('href', '/publication/product-1-slug-pub-product-1');
    link.focus();
    expect(link).toHaveFocus();
  });

  it('opens the publication with the catalog context when clicked', async () => {
    const user = userEvent.setup();
    renderCard();

    await user.click(screen.getByRole('link', { name: 'Ver Zapatillas urbanas' }));

    expect(screen.getByTestId('destination')).toHaveTextContent(
      '/publication/product-1-slug-pub-product-1|product-1-slug-pub-product-1|{"from":{"shopSlug":null,"name":"mesa","page":2,"size":48}}',
    );
  });

  it('opens the publication with Enter', async () => {
    const user = userEvent.setup();
    renderCard();

    screen.getByRole('link', { name: 'Ver Zapatillas urbanas' }).focus();
    await user.keyboard('{Enter}');

    expect(screen.getByRole('heading', { name: 'Detalle' })).toBeInTheDocument();
  });

  it('opens the publication with Space', async () => {
    const user = userEvent.setup();
    renderCard();

    screen.getByRole('link', { name: 'Ver Zapatillas urbanas' }).focus();
    await user.keyboard(' ');

    expect(screen.getByRole('heading', { name: 'Detalle' })).toBeInTheDocument();
  });

  it('links to the nested shop detail when the catalog belongs to a shop', async () => {
    const user = userEvent.setup();
    const shopFrom: CatalogLocation = {
      shopSlug: 'seller-1',
      name: 'mesa',
      page: 2,
      size: 48,
    };

    renderCard(buildProduct(), shopFrom);

    const link = screen.getByRole('link', { name: 'Ver Zapatillas urbanas' });

    expect(link).toHaveAttribute('href', '/shop/seller-1/publication/product-1-slug-pub-product-1');

    await user.click(link);

    expect(screen.getByTestId('destination')).toHaveTextContent(
      '/shop/seller-1/publication/product-1-slug-pub-product-1|product-1-slug-pub-product-1|{"from":{"shopSlug":"seller-1","name":"mesa","page":2,"size":48}}',
    );
  });

  it('shows the quick add action with an accessible label and no stock copy', () => {
    renderCard();

    const card = screen.getByRole('article');

    expect(card).toHaveAccessibleName('Zapatillas urbanas');
    expect(
      screen.getByRole('button', { name: 'Agregar Zapatillas urbanas al carrito' }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/stock|disponibles/i)).not.toBeInTheDocument();
  });

  it('adds one unit without navigating when quick adding inside a shop', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch');
    renderCard(buildProduct(), catalogFrom, shop);

    fireEvent.click(
      screen.getByRole('button', { name: 'Agregar Zapatillas urbanas al carrito' }),
    );

    await waitFor(() => {
      const carts = JSON.parse(screen.getByTestId('cart-probe').textContent ?? '[]') as Array<{
        sellerAccountId: string;
        items: Array<{ productId: string; quantity: number }>;
      }>;

      expect(carts[0]?.sellerAccountId).toBe('seller-1');
      expect(carts[0]?.items[0]).toEqual(
        expect.objectContaining({ productId: 'product-1', quantity: 1 }),
      );
    });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.getByTestId('location')).toHaveTextContent('/');
  });

  it('disables the quick add action when the product has zero stock', () => {
    renderCard(buildProduct({ stock: 0 }));

    expect(
      screen.getByRole('button', { name: 'Agregar Zapatillas urbanas al carrito' }),
    ).toBeDisabled();
  });

  it('shows an accessible error without navigating when global quick add fails', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('network down'));
    renderCard();

    fireEvent.click(
      screen.getByRole('button', { name: 'Agregar Zapatillas urbanas al carrito' }),
    );

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se pudo agregar el producto al carrito',
    );
    expect(screen.getByTestId('cart-probe')).toHaveTextContent('[]');
    expect(screen.getByTestId('location')).toHaveTextContent('/');
  });
});
