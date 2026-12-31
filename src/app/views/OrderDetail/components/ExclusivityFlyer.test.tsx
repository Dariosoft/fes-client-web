import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ExclusivityFlyer } from './ExclusivityFlyer';

describe('ExclusivityFlyer', () => {
  it('shows the buyer message with a lock icon and no external image', () => {
    const { container } = render(<ExclusivityFlyer viewerRole="BUYER" />);

    expect(screen.getByRole('note')).toHaveTextContent(
      'Solo el vendedor puede realizar esta acción',
    );
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    expect(container.querySelector('img')).toBeNull();
  });

  it('shows the seller message', () => {
    render(<ExclusivityFlyer viewerRole="SELLER" />);

    expect(screen.getByRole('note')).toHaveTextContent(
      'Solo el comprador puede confirmar la recepción',
    );
  });
});
