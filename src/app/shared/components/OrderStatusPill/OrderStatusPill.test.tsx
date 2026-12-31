import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ORDER_STATUS_VISUALS, OrderStatusPill } from './OrderStatusPill';

describe('OrderStatusPill', () => {
  it('renders the agreed label and fixed hex palette for each status', () => {
    const cases = [
      ['PLACED', 'Pedido realizado', 'bg-[#bae6fd]', 'text-[#082f49]'],
      ['PREPARING', 'En preparación', 'bg-[#fde68a]', 'text-[#422006]'],
      ['SHIPPED', 'Enviado', 'bg-[#15803d]', 'text-white'],
      ['RECEIVED', 'Recibido', 'bg-black', 'text-white'],
    ] as const;

    for (const [status, label, background, text] of cases) {
      const { unmount } = render(<OrderStatusPill status={status} />);
      const pill = screen.getByText(label);

      expect(pill).toBeInTheDocument();
      expect(pill).toHaveClass(background, text);
      expect(pill.className).not.toMatch(/var\(|text-popup|bg-popup|bg-primary/);
      unmount();
    }
  });

  it('never uses storefront theme tokens in the visual map', () => {
    for (const visual of Object.values(ORDER_STATUS_VISUALS)) {
      expect(visual.className).toMatch(/#[0-9a-f]{6}|text-white|bg-black/);
      expect(visual.className).not.toMatch(/var\(--|popup|primary|secondary|highlight/);
    }
  });
});
