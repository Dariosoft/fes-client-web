import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CurrencyTotals } from './CurrencyTotals';

describe('CurrencyTotals', () => {
  it('renders one accessible row per currency with formatted prices', () => {
    render(
      <CurrencyTotals
        label="Totales del pedido"
        totals={[
          { currency: 'ARS', total: 1000 },
          { currency: 'USD', total: 20.5 },
        ]}
      />,
    );

    const list = screen.getByLabelText('Totales del pedido');

    expect(list.tagName).toBe('DL');
    expect(screen.getByText('Total en ARS')).toBeInTheDocument();
    expect(screen.getByText('Total en USD')).toBeInTheDocument();
    expect(screen.getByText(/\$\s1\.000,00/)).toBeInTheDocument();
    expect(screen.getByText(/US\$\s20,50/)).toBeInTheDocument();
  });

  it('uses the default label and renders nothing for an empty list', () => {
    const { container } = render(<CurrencyTotals totals={[{ currency: 'EUR', total: 5 }]} />);

    expect(screen.getByLabelText('Totales')).toBeInTheDocument();
    container.remove();

    const empty = render(<CurrencyTotals totals={[]} />);

    expect(empty.container).toBeEmptyDOMElement();
  });
});
