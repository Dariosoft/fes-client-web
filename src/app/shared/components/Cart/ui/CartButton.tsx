import { ShoppingCart } from 'lucide-react';
import {
  buildGlobalCartButtonLabel,
  buildShopCartButtonLabel,
} from '../constants';
import { useCart } from '../hooks/use-cart/use-cart';

const CART_BUTTON_CLASS =
  'relative col-start-3 row-start-1 inline-flex size-11 shrink-0 cursor-pointer items-center justify-center justify-self-end rounded-xl bg-transparent text-accent transition-colors duration-200 ease-out hover:bg-accent/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none';

export function CartButton() {
  const { target, cartCount, unitCount, openCart } = useCart();
  const isGlobal = target.mode === 'global';
  const count = isGlobal ? cartCount : unitCount;
  const label = isGlobal
    ? buildGlobalCartButtonLabel(cartCount)
    : buildShopCartButtonLabel(unitCount);

  return (
    <button
      type="button"
      aria-label={label}
      onClick={openCart}
      className={CART_BUTTON_CLASS}
    >
      <ShoppingCart aria-hidden="true" className="size-7" />
      <span
        aria-hidden="true"
        className="absolute -top-1 -right-1 inline-flex min-w-5 items-center justify-center rounded-full bg-accent px-1 text-xs leading-5 font-bold text-on-accent"
      >
        {count}
      </span>
    </button>
  );
}
