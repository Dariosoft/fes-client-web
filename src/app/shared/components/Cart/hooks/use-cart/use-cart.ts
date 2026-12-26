import { useContext } from 'react';
import { CartProviderContext, type CartContextValue } from '../../CartProviderContext';

export function useCart(): CartContextValue {
  const context = useContext(CartProviderContext);

  if (context === null) {
    throw new Error('useCart must be used within a CartProvider');
  }

  return context;
}
