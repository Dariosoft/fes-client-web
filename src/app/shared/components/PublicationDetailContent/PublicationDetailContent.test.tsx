import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithCart } from '../../../../test/render-with-cart';
import type { PublicShop } from '../../api/account/types';
import type { PublicationDetail } from '../../api/catalog/types';
import { PublicationDetailContent } from './PublicationDetailContent';

const publication: PublicationDetail = {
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
};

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

function renderContent(currentPublication = publication, currentShop: PublicShop | null = shop) {
  return renderWithCart(
    <PublicationDetailContent publication={currentPublication} shop={currentShop} />,
  );
}

describe('PublicationDetailContent', () => {
  it('renders the gallery, name, price, stock, description and shop block', () => {
    renderContent();

    expect(
      screen.getByRole('heading', { level: 1, name: 'Zapatillas urbanas' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Zapatillas urbanas' })).toHaveAttribute(
      'src',
      'https://cdn.fes.test/zapatillas.webp',
    );
    expect(screen.getByText(/\$\s45\.999,50/)).toBeInTheDocument();
    expect(screen.getByText('3 disponibles')).toBeInTheDocument();
    expect(screen.getByText('Suela de goma, talle 42, uso diario.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Tienda' })).toBeInTheDocument();
    expect(screen.getByText('Bazar del Sur')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver tienda Bazar del Sur' })).toHaveAttribute(
      'href',
      '/shop/bazar-del-sur-b7k2m9',
    );
  });

  it('does not render the shop description inside the detail', () => {
    renderContent();

    expect(screen.queryByText('Artículos para el hogar.')).not.toBeInTheDocument();
  });

  it('shows the missing description copy without a shop', () => {
    renderContent({ ...publication, description: null, stock: null }, null);

    expect(screen.getByText('Este producto no tiene descripción.')).toBeInTheDocument();
    expect(screen.getByText('Disponible')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 2, name: 'Tienda' })).not.toBeInTheDocument();
  });

  it('renders the category pill between the name and the price', () => {
    renderContent({
      ...publication,
      category: { id: 'cat-1', name: 'Calzado' },
    });

    const name = screen.getByRole('heading', { level: 1, name: 'Zapatillas urbanas' });
    const pill = screen.getByLabelText('Categoría: Calzado');
    const price = screen.getByText(/\$\s45\.999,50/);

    expect(pill).toHaveTextContent('Calzado');
    expect(
      name.compareDocumentPosition(pill) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      pill.compareDocumentPosition(price) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Zapatillas urbanas' })).toBeInTheDocument();
    expect(screen.getByText('3 disponibles')).toBeInTheDocument();
    expect(screen.getByText('Suela de goma, talle 42, uso diario.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Tienda' })).toBeInTheDocument();
  });

  it('does not render the category pill when the publication has no category', () => {
    renderContent({ ...publication, category: null });

    expect(screen.queryByLabelText(/Categoría/)).not.toBeInTheDocument();
    expect(screen.getByText(/\$\s45\.999,50/)).toBeInTheDocument();
  });

  it('renders the add-to-cart panel between the stock line and the description', () => {
    renderContent();

    const stock = screen.getByText('3 disponibles');
    const quantity = screen.getByLabelText('Cantidad');
    const addButton = screen.getByRole('button', { name: 'Agregar al carrito' });
    const description = screen.getByRole('heading', { level: 2, name: 'Descripción' });

    expect(
      stock.compareDocumentPosition(quantity) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      addButton.compareDocumentPosition(description) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('renders the out-of-stock state in the add-to-cart panel', () => {
    renderContent({ ...publication, stock: 0 });

    expect(screen.getByLabelText('Cantidad')).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Agregar al carrito' })).toBeDisabled();
  });
});
