import { createContext } from 'react';
import type {
  CartItemSnapshot,
  CartShop,
} from '../../lib/cart/cart-operations';
import type { CartRouteTarget, ShopCart } from '../../lib/cart/cart-types';

export type CartContextValue = {
  carts: ShopCart[];
  target: CartRouteTarget;
  currentShopName: string | null;
  activeCart: ShopCart | null;
  isOpen: boolean;
  cartCount: number;
  unitCount: number;
  addItem: (shop: CartShop, item: CartItemSnapshot, quantity: number) => void;
  incrementItem: (sellerAccountId: string, productId: string) => void;
  decrementItem: (sellerAccountId: string, productId: string) => void;
  removeItem: (sellerAccountId: string, productId: string) => void;
  removeCart: (sellerAccountId: string) => void;
  openCart: () => void;
  closeCart: () => void;
};

export const CartProviderContext = createContext<CartContextValue | null>(null);
