import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ShopStatus } from './ShopStatus';

describe('ShopStatus', () => {
  it('announces the shop loading state', () => {
    render(<ShopStatus status="loading" />);

    const status = screen.getByRole('status');

    expect(status).toHaveAttribute('aria-live', 'polite');
    expect(status).toHaveTextContent('Cargando tienda…');
  });

  it('announces the shop error and retries from the keyboard', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();

    render(<ShopStatus status="error" onRetry={onRetry} />);

    expect(screen.getByRole('alert')).toHaveTextContent(
      'No pudimos cargar la tienda. Revisá tu conexión e intentá de nuevo.',
    );

    await user.tab();
    expect(screen.getByRole('button', { name: 'Reintentar' })).toHaveFocus();

    await user.keyboard('{Enter}');
    expect(onRetry).toHaveBeenCalledOnce();
  });
});
