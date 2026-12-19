import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import type { Publication, PublicationCategory } from '../../../api/catalog/types';
import type { CatalogLocation } from '../../../lib/catalog-location/catalog-location';
import { groupProductsByCategory } from '../group-products-by-category/group-products-by-category';
import { ProductCategoryGroups } from './ProductCategoryGroups';

const shopFrom: CatalogLocation = {
  shopSlug: 'seller-1',
  name: '',
  page: 1,
  size: 24,
};

function buildProduct(
  id: string,
  name: string,
  category: PublicationCategory | null,
): Publication {
  return {
    id,
    slug: `${id}-slug`,
    publicId: `pub-${id}`,
    name,
    price: 1000,
    currency: 'ARS',
    stock: 1,
    category,
    images: [],
  };
}

function buildGroups() {
  return groupProductsByCategory([
    buildProduct('product-1', 'Zapatillas urbanas', { id: 'cat-calzado', name: 'Calzado' }),
    buildProduct('product-2', 'Billetera', null),
    buildProduct('product-3', 'Bufanda', { id: 'cat-accesorios', name: 'Accesorios' }),
  ]);
}

function LocationProbe() {
  const location = useLocation();

  return <p data-testid="location">{`${location.pathname}${location.search}`}</p>;
}

function renderGroups(groups = buildGroups()) {
  return render(
    <MemoryRouter initialEntries={['/shop/seller-1']}>
      <Routes>
        <Route
          path="/shop/seller-1"
          element={<ProductCategoryGroups groups={groups} size={24} from={shopFrom} />}
        />
        <Route path="/shop/:shopSlug/publication/:productRef" element={<LocationProbe />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('ProductCategoryGroups', () => {
  it('renders every group section open by default with its header text', () => {
    renderGroups();

    const accesoriosButton = screen.getByRole('button', { name: 'Accesorios' });
    const calzadoButton = screen.getByRole('button', { name: 'Calzado' });
    const uncategorizedButton = screen.getByRole('button', { name: 'Sin categoria' });

    expect(accesoriosButton).toHaveAttribute('aria-expanded', 'true');
    expect(calzadoButton).toHaveAttribute('aria-expanded', 'true');
    expect(uncategorizedButton).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getAllByRole('region')).toHaveLength(3);
    expect(screen.getByRole('heading', { name: 'Bufanda' })).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Zapatillas urbanas' })).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Billetera' })).toBeVisible();
  });

  it('collapses and expands only the toggled group while keeping its products', async () => {
    const user = userEvent.setup();
    renderGroups();

    const accesoriosButton = screen.getByRole('button', { name: 'Accesorios' });
    const calzadoButton = screen.getByRole('button', { name: 'Calzado' });
    const panel = document.getElementById(accesoriosButton.getAttribute('aria-controls') ?? '');

    await user.click(accesoriosButton);

    expect(accesoriosButton).toHaveAttribute('aria-expanded', 'false');
    expect(panel).toHaveAttribute('aria-hidden', 'true');
    expect(panel).toHaveAttribute('inert');
    expect(
      within(panel as HTMLElement).getByRole('heading', { name: 'Bufanda', hidden: true }),
    ).toBeInTheDocument();
    expect(calzadoButton).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('heading', { name: 'Zapatillas urbanas' })).toBeVisible();

    await user.click(accesoriosButton);

    expect(accesoriosButton).toHaveAttribute('aria-expanded', 'true');
    expect(panel).not.toHaveAttribute('aria-hidden');
    expect(panel).not.toHaveAttribute('inert');
    expect(screen.getByRole('heading', { name: 'Bufanda' })).toBeVisible();
    expect(calzadoButton).toHaveAttribute('aria-expanded', 'true');
  });

  it('toggles a group with Enter and Space and links aria-controls to the panel', async () => {
    const user = userEvent.setup();
    renderGroups();

    const button = screen.getByRole('button', { name: 'Calzado' });
    const panelId = button.getAttribute('aria-controls');
    const panel = document.getElementById(panelId ?? '');

    expect(panel).not.toBeNull();
    expect(panel).toContainElement(screen.getByRole('heading', { name: 'Zapatillas urbanas' }));

    button.focus();
    await user.keyboard('{Enter}');
    expect(button).toHaveAttribute('aria-expanded', 'false');

    await user.keyboard(' ');
    expect(button).toHaveAttribute('aria-expanded', 'true');
  });

  it('applies custom category colors as the section palette with readable text', () => {
    renderGroups(
      groupProductsByCategory([
        buildProduct('product-1', 'Zapatillas urbanas', {
          id: 'cat-calzado',
          name: 'Calzado',
          backgroundColor: '#123456',
          borderColor: '#abcdef',
        }),
      ]),
    );

    const section = screen.getByRole('button', { name: 'Calzado' }).closest('section');
    const panel = document.getElementById(
      screen.getByRole('button', { name: 'Calzado' }).getAttribute('aria-controls') ?? '',
    );

    expect(section?.style.backgroundColor).toBe('rgb(18, 52, 86)');
    expect(section?.style.borderColor).toBe('rgb(171, 205, 239)');
    expect(section?.style.color).toBe('rgb(255, 255, 255)');
    expect(panel?.style.borderColor).toBe('rgb(171, 205, 239)');
  });

  it('uses the client app background when background or border are disabled', () => {
    renderGroups(
      groupProductsByCategory([
        buildProduct('product-1', 'Zapatillas urbanas', {
          id: 'cat-calzado',
          name: 'Calzado',
          backgroundColor: '#123456',
          borderColor: '#abcdef',
          backgroundColorEnabled: false,
          borderColorEnabled: false,
        }),
      ]),
    );

    const button = screen.getByRole('button', { name: 'Calzado' });
    const section = button.closest('section');
    const panel = document.getElementById(button.getAttribute('aria-controls') ?? '');

    expect(section?.style.backgroundColor).toBe('rgb(239, 236, 232)');
    expect(section?.style.borderColor).toBe('rgb(239, 236, 232)');
    expect(section?.style.color).toBe('rgb(0, 0, 0)');
    expect(panel?.style.borderColor).toBe('rgb(239, 236, 232)');
  });

  it('falls back to white background and the shop border color', () => {
    renderGroups();

    const section = screen.getByRole('button', { name: 'Calzado' }).closest('section');

    expect(section?.style.backgroundColor).toBe('rgb(255, 255, 255)');
    expect(section?.style.borderColor).toBe('var(--color-border)');
  });

  it('renders cards without showing their category inside the card', () => {
    renderGroups();

    const card = screen.getByRole('article', { name: 'Zapatillas urbanas' });

    expect(within(card).queryByText('Calzado')).not.toBeInTheDocument();
    expect(screen.getAllByText('Calzado')).toHaveLength(1);
  });

  it('links each card to the nested shop detail', async () => {
    const user = userEvent.setup();
    renderGroups();

    const link = screen.getByRole('link', { name: 'Ver Zapatillas urbanas' });

    expect(link).toHaveAttribute('href', '/shop/seller-1/publication/product-1-slug-pub-product-1');
    await user.click(link);
    expect(screen.getByTestId('location')).toHaveTextContent(
      '/shop/seller-1/publication/product-1-slug-pub-product-1',
    );
  });

  it('renders nothing when there are no groups', () => {
    const { container } = renderGroups([]);

    expect(container).toBeEmptyDOMElement();
  });

  it('marks the collapse icon as decorative', () => {
    const { container } = renderGroups();

    expect(container.querySelector('svg[aria-hidden="true"]')).not.toBeNull();
  });
});
