import { Link } from 'react-router-dom';
import { CART_COPY } from '../constants';

const CONTINUE_BUTTON_CLASS =
  'inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-xl bg-primary px-4 font-display font-bold text-on-primary transition duration-200 ease-out hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:scale-[0.98] motion-reduce:transition-none';

type ShopCartContinueButtonProps = {
  sellerAccountId: string;
  onClick?: () => void;
};

export function ShopCartContinueButton({
  sellerAccountId,
  onClick,
}: ShopCartContinueButtonProps) {
  return (
    <Link
      to={`/checkout/${encodeURIComponent(sellerAccountId)}`}
      className={CONTINUE_BUTTON_CLASS}
      onClick={onClick}
    >
      {CART_COPY.continueShopping}
    </Link>
  );
}
