import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  CartProviderContext,
  type CartContextValue,
} from '../../CartProviderContext';
import { useCart } from './use-cart';

function buildContextValue(overrides: Partial<CartContextValue> = {}): CartContextValue {
  return {
    carts: [],
    target: { mode: 'global' },
    currentShopName: null,
    activeCart: null,
    isOpen: false,
    cartCount: 0,
    unitCount: 0,
    addItem: vi.fn(),
    incrementItem: vi.fn(),
    decrementItem: vi.fn(),
    removeItem: vi.fn(),
    removeCart: vi.fn(),
    openCart: vi.fn(),
    closeCart: vi.fn(),
    ...overrides,
  };
}

function CartProbe() {
  const { cartCount, target, isOpen } = useCart();

  return (
    <p data-testid="cart-probe">
      {`${String(cartCount)}|${target.mode}|${String(isOpen)}`}
    </p>
  );
}

describe('useCart', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('consumes the cart context inside the provider', () => {
    const value = buildContextValue({ cartCount: 2, isOpen: true });

    render(
      <CartProviderContext.Provider value={value}>
        <CartProbe />
      </CartProviderContext.Provider>,
    );

    expect(screen.getByTestId('cart-probe')).toHaveTextContent('2|global|true');
  });

  it('throws a clear error when used outside a provider', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    expect(() => render(<CartProbe />)).toThrow(
      'useCart must be used within a CartProvider',
    );
  });
});
