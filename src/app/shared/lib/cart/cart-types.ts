export type CartItem = {
  productId: string;
  name: string;
  unitPrice: number;
  currency: string;
  quantity: number;
  stock: number | null;
};

export type ShopCart = {
  sellerAccountId: string;
  shopSlug: string;
  shopName: string;
  items: CartItem[];
  updatedAt: number;
};

export type CartStorage = { version: 1; carts: ShopCart[] };

export type CartCurrencyTotal = { currency: string; total: number };

export type CartRouteTarget =
  | { mode: 'global' }
  | { mode: 'shop'; shopSlug: string | null; sellerAccountId: string | null };
