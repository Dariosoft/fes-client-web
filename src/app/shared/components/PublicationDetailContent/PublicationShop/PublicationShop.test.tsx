import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import type { PublicShop } from '../../../api/account/types';
import { PublicationShop } from './PublicationShop';

const shop: PublicShop = {
  sellerAccountId: 'seller-1',
  slug: 'bazar-del-sur',
  publicId: 'b7k2m9',
  name: 'Bazar del Sur',
  description: null,
  headerBackground: '#f8f6f3',
  background: '#3f3a35',
  primary: '#5b544e',
  highlight: '#bd7228',
  card: '#d9d3cd',
  logo: null,
};

function renderShop(currentShop: PublicShop | null) {
  return render(
    <MemoryRouter>
      <PublicationShop shop={currentShop} />
    </MemoryRouter>,
  );
}

describe('PublicationShop', () => {
  it('links to the shop with an accessible name', () => {
    renderShop(shop);

    const link = screen.getByRole('link', { name: 'Ver tienda Bazar del Sur' });

    expect(link).toHaveAttribute('href', '/shop/bazar-del-sur-b7k2m9');
    expect(screen.getByRole('heading', { level: 2, name: 'Tienda' })).toBeInTheDocument();
    expect(screen.getByText('Bazar del Sur')).toBeInTheDocument();
    expect(link.querySelector('svg')).toHaveClass('size-4');
  });

  it('is reachable with the keyboard', () => {
    renderShop(shop);

    const link = screen.getByRole('link', { name: 'Ver tienda Bazar del Sur' });
    link.focus();

    expect(link).toHaveFocus();
  });

  it('renders nothing when there is no shop', () => {
    const { container } = renderShop(null);

    expect(container).toBeEmptyDOMElement();
  });
});
