import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { Link, MemoryRouter, useLocation } from 'react-router-dom';
import { ProductSearch } from './ProductSearch';

function LocationProbe() {
  const location = useLocation();

  return (
    <>
      <p data-testid="location">{`${location.pathname}${location.search}`}</p>
      <Link to="/?name=mesa&page=1">Ir a mesas</Link>
      <Link to="/shop/otra-tienda">Otra tienda</Link>
    </>
  );
}

function renderSearch(initialEntry = '/') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <ProductSearch />
      <LocationProbe />
    </MemoryRouter>,
  );
}

function currentLocation(): string {
  return screen.getByTestId('location').textContent ?? '';
}

function shopCheckbox() {
  return screen.getByRole('checkbox', { name: 'Buscar solo dentro de esta tienda' });
}

describe('ProductSearch', () => {
  it('renders a search form that reflects the name from the URL', () => {
    renderSearch('/?name=silla&page=2');

    expect(screen.getByRole('search', { name: 'Buscar productos' })).toBeInTheDocument();
    expect(screen.getByRole('searchbox', { name: 'Buscar productos por nombre' })).toHaveValue(
      'silla',
    );
    expect(
      screen.getByRole('searchbox', { name: 'Buscar productos por nombre' }).parentElement,
    ).toHaveClass('border-highlight');
    const button = screen.getByRole('button', { name: 'Buscar' });

    expect(button).toBeInTheDocument();
    expect(button).toHaveClass('bg-highlight', 'text-on-highlight', 'active:scale-90');
    expect(button).not.toHaveClass('bg-card');
  });

  it('applies the term with Enter and resets to page 1', async () => {
    const user = userEvent.setup();
    renderSearch();
    const searchbox = screen.getByRole('searchbox', { name: 'Buscar productos por nombre' });

    await user.type(searchbox, 'mesa ratona{Enter}');

    expect(currentLocation()).toBe('/?name=mesa+ratona&page=1');
  });

  it('applies the term with the magnifier button', async () => {
    const user = userEvent.setup();
    renderSearch('/?name=viejo&page=4');
    const searchbox = screen.getByRole('searchbox', { name: 'Buscar productos por nombre' });

    await user.clear(searchbox);
    await user.type(searchbox, 'lampara');
    await user.click(screen.getByRole('button', { name: 'Buscar' }));

    expect(currentLocation()).toBe('/?name=lampara&page=1');
  });

  it('limits the applied term to 100 characters', async () => {
    const user = userEvent.setup();
    renderSearch();
    const searchbox = screen.getByRole('searchbox', { name: 'Buscar productos por nombre' });

    expect(searchbox).toHaveAttribute('maxlength', '100');

    await user.click(searchbox);
    fireEvent.change(searchbox, { target: { value: 'a'.repeat(150) } });
    await user.keyboard('{Enter}');

    expect(currentLocation()).toBe(`/?name=${'a'.repeat(100)}&page=1`);
  });

  it('omits the name when the term is empty or whitespace', async () => {
    const user = userEvent.setup();
    renderSearch('/?name=silla&page=3');
    const searchbox = screen.getByRole('searchbox', { name: 'Buscar productos por nombre' });

    await user.clear(searchbox);
    await user.type(searchbox, '   ');
    await user.keyboard('{Enter}');

    expect(currentLocation()).toBe('/?page=1');
  });

  it('does not navigate while the visitor types', async () => {
    const user = userEvent.setup();
    renderSearch('/?name=silla&page=2');

    await user.type(screen.getByRole('searchbox', { name: 'Buscar productos por nombre' }), 'azul');

    expect(currentLocation()).toBe('/?name=silla&page=2');
  });

  it('syncs the input with searches applied elsewhere', async () => {
    const user = userEvent.setup();
    renderSearch();

    await user.click(screen.getByRole('link', { name: 'Ir a mesas' }));

    expect(screen.getByRole('searchbox', { name: 'Buscar productos por nombre' })).toHaveValue(
      'mesa',
    );
  });

  it('keeps the active page size when a new search is applied', async () => {
    const user = userEvent.setup();
    renderSearch('/?page=2&size=48');

    await user.type(screen.getByRole('searchbox', { name: 'Buscar productos por nombre' }), 'mesa');
    await user.click(screen.getByRole('button', { name: 'Buscar' }));

    expect(currentLocation()).toBe('/?name=mesa&page=1&size=48');
  });

  it('does not show the search-within-shop option outside a shop page', () => {
    renderSearch('/publication/product-1');

    expect(
      screen.queryByRole('checkbox', { name: 'Buscar solo dentro de esta tienda' }),
    ).not.toBeInTheDocument();
  });

  it('shows the search-within-shop option checked by default on a shop page', () => {
    renderSearch('/shop/seller-1');

    expect(shopCheckbox()).toBeChecked();
  });

  it('shows the search-within-shop option checked by default on a nested detail', () => {
    renderSearch('/shop/seller-1/publication/product-1');

    expect(shopCheckbox()).toBeChecked();
  });

  it('searches inside the shop from the nested detail with the option checked', async () => {
    const user = userEvent.setup();
    renderSearch('/shop/seller-1/publication/product-1');
    const searchbox = screen.getByRole('searchbox', { name: 'Buscar productos por nombre' });

    await user.type(searchbox, 'mesa{Enter}');

    expect(currentLocation()).toBe('/shop/seller-1?name=mesa&page=1');
  });

  it('searches the whole catalog from the nested detail with the option unchecked', async () => {
    const user = userEvent.setup();
    renderSearch('/shop/seller-1/publication/product-1');

    await user.click(shopCheckbox());
    await user.type(screen.getByRole('searchbox', { name: 'Buscar productos por nombre' }), 'mesa');
    await user.click(screen.getByRole('button', { name: 'Buscar' }));

    expect(currentLocation()).toBe('/?name=mesa&page=1');
  });

  it('keeps the search inside the shop when the option stays checked', async () => {
    const user = userEvent.setup();
    renderSearch('/shop/seller-1');
    const searchbox = screen.getByRole('searchbox', { name: 'Buscar productos por nombre' });

    await user.type(searchbox, 'mesa{Enter}');

    expect(currentLocation()).toBe('/shop/seller-1?name=mesa&page=1');
  });

  it('searches the whole catalog when the option is unchecked', async () => {
    const user = userEvent.setup();
    renderSearch('/shop/seller-1?page=2&size=48');

    await user.click(shopCheckbox());
    await user.type(screen.getByRole('searchbox', { name: 'Buscar productos por nombre' }), 'mesa');
    await user.click(screen.getByRole('button', { name: 'Buscar' }));

    expect(currentLocation()).toBe('/?name=mesa&page=1&size=48');
  });

  it('keeps the shop scope with an empty term', async () => {
    const user = userEvent.setup();
    renderSearch('/shop/seller-1?name=viejo');
    const searchbox = screen.getByRole('searchbox', { name: 'Buscar productos por nombre' });

    await user.clear(searchbox);
    await user.type(searchbox, '   ');
    await user.keyboard('{Enter}');

    expect(currentLocation()).toBe('/shop/seller-1?page=1');
  });

  it('checks the option again when the visitor moves to another shop', async () => {
    const user = userEvent.setup();
    renderSearch('/shop/seller-1');

    await user.click(shopCheckbox());
    expect(shopCheckbox()).not.toBeChecked();

    await user.click(screen.getByRole('link', { name: 'Otra tienda' }));

    expect(currentLocation()).toBe('/shop/otra-tienda');
    expect(shopCheckbox()).toBeChecked();
  });
});
