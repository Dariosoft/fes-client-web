import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { OrderDetail } from '../../../shared/api/orders/types';
import { OrderHeader } from './OrderHeader';

const detail: OrderDetail = {
  id: 'order-1',
  createdAt: '2026-12-31T14:00:00Z',
  shopName: 'Bazar del Sur',
  sellerAccountId: 'seller-1',
  items: [
    {
      productId: 'product-1',
      name: 'Zapatillas urbanas',
      unitPrice: 1000,
      currency: 'ARS',
      quantity: 1,
      stock: 5,
    },
  ],
  totalsByCurrency: [{ currency: 'ARS', total: 1000 }],
  status: 'SHIPPED',
  deliveryAddress: {
    street: 'Calle 1',
    number: '10',
    locality: 'Centro',
    postalCode: '5000',
    province: 'Córdoba',
  },
  deliveryNotes: null,
  permissions: ['RECEIVE'],
  timeline: [],
  viewerRole: 'BUYER',
};

describe('OrderHeader', () => {
  it('shows order number, date, shop and integrated status pill', () => {
    render(<OrderHeader detail={detail} />);

    expect(screen.getByRole('heading', { name: 'Pedido order-1' })).toBeInTheDocument();
    expect(screen.getByText(/Fecha: /)).toBeInTheDocument();
    expect(screen.getByText('Tienda: Bazar del Sur')).toBeInTheDocument();
    expect(screen.getByText('Enviado')).toHaveClass('bg-[#15803d]', 'text-white');
  });
});
