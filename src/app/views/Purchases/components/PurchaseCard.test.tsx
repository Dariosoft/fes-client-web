import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import type { OrderSummary } from '../../../shared/api/orders/types';
import { PURCHASES_COPY } from '../constants';
import { PurchaseCard } from './PurchaseCard';

const purchase: OrderSummary = {
  id: 'order-1',
  createdAt: '2026-12-31T14:00:00Z',
  shopName: 'Bazar del Sur',
  status: 'PREPARING',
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
  totalsByCurrency: [
    { currency: 'ARS', total: 2000 },
    { currency: 'USD', total: 20 },
  ],
};

describe('PurchaseCard', () => {
  it('shows the order mini detail, per-currency totals, pill and detail link', () => {
    render(
      <MemoryRouter>
        <PurchaseCard purchase={purchase} />
      </MemoryRouter>,
    );

    const link = screen.getByRole('link', { name: `${PURCHASES_COPY.openDetailLabel} order-1` });

    expect(link).toHaveAttribute('href', '/pedidos/order-1');
    expect(screen.getByRole('heading', { name: 'Pedido order-1' })).toBeInTheDocument();
    expect(screen.getByText('Tienda: Bazar del Sur')).toBeInTheDocument();
    expect(screen.getByText(/Fecha: /)).toBeInTheDocument();
    expect(screen.getByText('2 × Zapatillas urbanas')).toBeInTheDocument();
    expect(screen.getByText('1 × Billetera')).toBeInTheDocument();
    expect(screen.getByText('Total en ARS')).toBeInTheDocument();
    expect(screen.getByText('Total en USD')).toBeInTheDocument();
    expect(screen.getByText('En preparación')).toHaveClass('bg-[#fde68a]', 'text-[#422006]');
  });

  it('encodes the order id in the detail link', () => {
    render(
      <MemoryRouter>
        <PurchaseCard purchase={{ ...purchase, id: 'order/1' }} />
      </MemoryRouter>,
    );

    expect(screen.getByRole('link')).toHaveAttribute('href', '/pedidos/order%2F1');
  });
});
