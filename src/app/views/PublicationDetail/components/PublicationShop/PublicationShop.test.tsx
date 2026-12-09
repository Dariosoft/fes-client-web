import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { PublicationShop } from './PublicationShop';

function renderShop(shop: { name: string; description: string | null } | null) {
  return render(
    <MemoryRouter>
      <PublicationShop shop={shop} sellerAccountId="seller/1" />
    </MemoryRouter>,
  );
}

describe('PublicationShop', () => {
  it('links to the shop with an accessible name', () => {
    renderShop({ name: 'Bazar del Sur', description: null });

    const link = screen.getByRole('link', { name: 'Ver tienda Bazar del Sur' });

    expect(link).toHaveAttribute('href', '/shop/seller%2F1');
    expect(screen.getByRole('heading', { level: 2, name: 'Tienda' })).toBeInTheDocument();
    expect(screen.getByText('Bazar del Sur')).toBeInTheDocument();
  });

  it('is reachable with the keyboard', () => {
    renderShop({ name: 'Bazar del Sur', description: null });

    const link = screen.getByRole('link', { name: 'Ver tienda Bazar del Sur' });
    link.focus();

    expect(link).toHaveFocus();
  });

  it('renders nothing when there is no shop', () => {
    const { container } = renderShop(null);

    expect(container).toBeEmptyDOMElement();
  });
});
