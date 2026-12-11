import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import type { PublicShop } from '../../api/account/types';
import type { PublicationDetail } from '../../api/catalog/types';
import { PublicationDetailContent } from './PublicationDetailContent';

const publication: PublicationDetail = {
  id: 'product-1',
  name: 'Zapatillas urbanas',
  price: 45999.5,
  currency: 'ARS',
  stock: 3,
  description: 'Suela de goma, talle 42, uso diario.',
  sellerAccountId: 'seller-1',
  images: [{ id: 'image-1', url: 'https://cdn.fes.test/zapatillas.webp' }],
};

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

function renderContent(currentPublication = publication, currentShop: PublicShop | null = shop) {
  return render(
    <MemoryRouter>
      <PublicationDetailContent publication={currentPublication} shop={currentShop} />
    </MemoryRouter>,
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
});
