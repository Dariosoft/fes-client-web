import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import type { OrderDetail } from '../../../shared/api/orders/types';
import { OrderSummarySection } from './OrderSummarySection';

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
  status: 'PREPARING',
  deliveryAddress: {
    label: 'Casa',
    street: 'Av. Siempre Viva',
    number: '742',
    locality: 'Springfield',
    postalCode: '1234',
    province: 'Buenos Aires',
  },
  deliveryNotes: 'Entregar por la tarde',
  permissions: ['ACCEPT'],
  timeline: [],
  viewerRole: 'SELLER',
};

describe('OrderSummarySection', () => {
  it('shows items with read-only prices, per-currency totals, address and notes', () => {
    render(<OrderSummarySection detail={detail} />);

    expect(screen.getByText('Zapatillas urbanas')).toBeInTheDocument();
    expect(screen.getByText('Cantidad: 2')).toBeInTheDocument();
    expect(screen.getByText('Billetera')).toBeInTheDocument();
    expect(screen.getByText('Total en ARS')).toBeInTheDocument();
    expect(screen.getByText('Total en USD')).toBeInTheDocument();
    expect(
      screen.getByText('Casa: Av. Siempre Viva 742, Springfield, Buenos Aires (1234)'),
    ).toBeInTheDocument();
    expect(screen.getByText('Entregar por la tarde')).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.queryByRole('spinbutton')).not.toBeInTheDocument();
  });

  it('hides notes when they are empty or absent', () => {
    render(
      <OrderSummarySection
        detail={{ ...detail, deliveryNotes: null, deliveryAddress: { ...detail.deliveryAddress, label: undefined } }}
      />,
    );

    expect(screen.queryByText('Observaciones')).not.toBeInTheDocument();
    expect(
      screen.getByText('Av. Siempre Viva 742, Springfield, Buenos Aires (1234)'),
    ).toBeInTheDocument();
  });

  it('does not expose editable inputs for item prices', async () => {
    const user = userEvent.setup();
    const { container } = render(<OrderSummarySection detail={detail} />);

    expect(container.querySelectorAll('input')).toHaveLength(0);

    await user.tab();

    expect(screen.queryByRole('spinbutton')).not.toBeInTheDocument();
  });
});
