import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CartTotals } from './CartTotals';

describe('CartTotals', () => {
  it('renders a single currency total', () => {
    render(<CartTotals totals={[{ currency: 'ARS', total: 45999.5 }]} />);

    expect(screen.getByText('Total en ARS')).toBeInTheDocument();
    expect(screen.getByText(/\$\s45\.999,50/)).toBeInTheDocument();
  });

  it('renders one row per currency in the received order', () => {
    render(
      <CartTotals
        totals={[
          { currency: 'ARS', total: 1000 },
          { currency: 'USD', total: 20 },
          { currency: 'EUR', total: 15.5 },
        ]}
      />,
    );

    const labels = screen.getAllByText(/^Total en /).map((node) => node.textContent);

    expect(labels).toEqual(['Total en ARS', 'Total en USD', 'Total en EUR']);
  });

  it('formats decimal totals with the shared price formatter', () => {
    render(<CartTotals totals={[{ currency: 'USD', total: 1234.5 }]} />);

    expect(screen.getByText(/US\$\s1\.234,50/)).toBeInTheDocument();
  });

  it('exposes an accessible list of totals', () => {
    render(<CartTotals totals={[{ currency: 'ARS', total: 10 }]} />);

    const totals = screen.getByLabelText('Totales del carrito');

    expect(totals.tagName).toBe('DL');
    expect(screen.getByText('Total en ARS').tagName).toBe('DT');
    expect(screen.getByText(/\$\s10,00/).tagName).toBe('DD');
  });

  it('renders nothing when there are no totals', () => {
    const { container } = render(<CartTotals totals={[]} />);

    expect(container).toBeEmptyDOMElement();
  });
});
