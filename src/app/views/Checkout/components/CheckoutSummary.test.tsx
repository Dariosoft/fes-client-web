import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { ShopCart } from '../../../shared/lib/cart/cart-types';
import { CheckoutSummary } from './CheckoutSummary';

const cart: ShopCart = {
  sellerAccountId: 'seller-1',
  shopSlug: 'bazar-del-sur-b7k2m9',
  shopName: 'Bazar del Sur',
  updatedAt: Date.now(),
  items: [
    {
      productId: 'product-1',
      name: 'Zapatillas urbanas',
      unitPrice: 1000,
      currency: 'ARS',
      quantity: 2,
      stock: 5,
    },
    {
      productId: 'product-2',
      name: 'Billetera',
      unitPrice: 20,
      currency: 'USD',
      quantity: 1,
      stock: 5,
    },
  ],
};

describe('CheckoutSummary', () => {
  it('shows products, quantities and separate totals per currency', () => {
    render(<CheckoutSummary cart={cart} />);

    expect(screen.getByRole('heading', { name: 'Resumen de tu compra' })).toBeInTheDocument();
    expect(screen.getByText('Bazar del Sur')).toBeInTheDocument();
    expect(screen.getByText('Zapatillas urbanas')).toBeInTheDocument();
    expect(screen.getByText('Cantidad: 2')).toBeInTheDocument();
    expect(screen.getByText('Billetera')).toBeInTheDocument();
    expect(screen.getByText('Cantidad: 1')).toBeInTheDocument();
    expect(screen.getByText('Total en ARS')).toBeInTheDocument();
    expect(screen.getByText('Total en USD')).toBeInTheDocument();
    expect(screen.getAllByText(/\$\s2\.000,00/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/US\$\s20,00/).length).toBeGreaterThan(0);
  });

  it('shows an empty state when there is no cart', () => {
    render(<CheckoutSummary cart={null} />);

    expect(screen.getByRole('heading', { name: 'No hay productos en esta tienda' })).toBeInTheDocument();
    expect(screen.queryByText('Total en ARS')).not.toBeInTheDocument();
  });

  it('shows the empty state for an empty cart', () => {
    render(<CheckoutSummary cart={{ ...cart, items: [] }} />);

    expect(screen.getByText('Agregá productos al carrito para continuar con la compra.')).toBeInTheDocument();
  });
});
