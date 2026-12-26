import { render, type RenderOptions, type RenderResult } from '@testing-library/react';
import type { ReactElement, ReactNode } from 'react';
import { MemoryRouter, type MemoryRouterProps } from 'react-router-dom';
import type { PublicShop } from '../app/shared/api/account/types';
import { CartProvider } from '../app/shared/components/Cart/ui/CartProvider';

export type RenderWithCartOptions = Omit<RenderOptions, 'wrapper'> & {
  currentShop?: PublicShop | null;
  initialEntries?: MemoryRouterProps['initialEntries'];
  initialIndex?: number;
  initialStorage?: Record<string, string>;
  withCartProvider?: boolean;
};

export function renderWithCart(
  ui: ReactElement,
  {
    currentShop = null,
    initialEntries = ['/'],
    initialIndex = 0,
    initialStorage,
    withCartProvider = true,
    ...renderOptions
  }: RenderWithCartOptions = {},
): RenderResult {
  if (initialStorage !== undefined) {
    for (const [key, value] of Object.entries(initialStorage)) {
      localStorage.setItem(key, value);
    }
  }

  function Wrapper({ children }: { children: ReactNode }) {
    const content = withCartProvider ? (
      <CartProvider currentShop={currentShop}>{children}</CartProvider>
    ) : (
      children
    );

    return (
      <MemoryRouter initialEntries={initialEntries} initialIndex={initialIndex}>
        {content}
      </MemoryRouter>
    );
  }

  return render(ui, { wrapper: Wrapper, ...renderOptions });
}
