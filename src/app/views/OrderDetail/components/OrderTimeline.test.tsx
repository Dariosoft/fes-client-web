import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { OrderTimeline } from './OrderTimeline';

describe('OrderTimeline', () => {
  it('shows four milestones with dates and actors for reached and dimmed pending ones', () => {
    render(
      <OrderTimeline
        timeline={[
          { eventType: 'PLACED', occurredAt: '2026-12-31T14:00:00Z', actorRole: 'BUYER' },
          { eventType: 'PREPARING', occurredAt: '2026-12-31T15:00:00Z', actorRole: 'SELLER' },
        ]}
      />,
    );

    const items = screen.getAllByRole('listitem');

    expect(items).toHaveLength(4);
    expect(items.map((item) => item.querySelector('p')?.textContent)).toEqual([
      'Pedido realizado',
      'En preparación',
      'Enviado',
      'Recibido',
    ]);
    expect(items[0]).toHaveAttribute('data-reached', 'true');
    expect(items[0]).toHaveTextContent('Comprador');
    expect(items[1]).toHaveTextContent('Vendedor');
    expect(items[2]).toHaveAttribute('data-reached', 'false');
    expect(items[2]).toHaveClass('opacity-50');
    expect(items[2]).toHaveTextContent('Pendiente');
    expect(items[3]).toHaveAttribute('data-reached', 'false');
  });

  it('renders the same four milestones when no events are present', () => {
    render(<OrderTimeline timeline={[]} />);

    expect(screen.getAllByRole('listitem')).toHaveLength(4);
    expect(screen.getAllByText('Pendiente')).toHaveLength(4);
  });
});
