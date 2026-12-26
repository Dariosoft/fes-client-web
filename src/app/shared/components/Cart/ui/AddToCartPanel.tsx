import { useEffect, useId, useRef, useState, type ChangeEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import type { PublicShop } from '../../../api/account/types';
import type { PublicationDetail } from '../../../api/catalog/types';
import { CART_COPY } from '../constants';
import { useAddToCart } from '../hooks/use-add-to-cart/use-add-to-cart';

type AddToCartPanelProps = {
  publication: PublicationDetail;
  shop: PublicShop | null;
  returnHref?: string;
};

const ACTION_BUTTON_CLASS =
  'inline-flex min-h-11 min-w-0 flex-1 cursor-pointer items-center justify-center rounded-xl bg-primary px-4 font-display font-bold text-on-primary transition duration-200 ease-out hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none';

function normalizeQuantity(rawValue: string, stock: number | null): number {
  const parsed = Number.parseInt(rawValue, 10);

  if (!Number.isFinite(parsed) || parsed < 1) {
    return 1;
  }

  if (stock !== null && parsed > stock) {
    return Math.max(1, stock);
  }

  return parsed;
}

export function AddToCartPanel({
  publication,
  shop,
  returnHref,
}: AddToCartPanelProps) {
  const inputId = useId();
  const navigate = useNavigate();
  const { addFromDetail, isPending, error } = useAddToCart();
  const [quantity, setQuantity] = useState(1);
  const [didAdd, setDidAdd] = useState(false);
  const isMountedRef = useRef(true);
  const isOutOfStock = publication.stock === 0;
  const successMessage = didAdd && error === null ? CART_COPY.addSuccess : '';

  useEffect(() => {
    isMountedRef.current = true;

    return () => {
      isMountedRef.current = false;
    };
  }, []);

  function handleQuantityChange(event: ChangeEvent<HTMLInputElement>) {
    setQuantity(normalizeQuantity(event.target.value, publication.stock));
  }

  async function handleAdd() {
    setDidAdd(false);

    const added = await addFromDetail({ publication, shop, quantity });

    if (isMountedRef.current && added) {
      setDidAdd(true);

      if (returnHref !== undefined) {
        void navigate(returnHref, { replace: true });
      }
    }
  }

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div className="flex min-w-0 flex-col gap-1">
        <label
          htmlFor={inputId}
          className="text-sm font-semibold text-muted-foreground"
        >
          {CART_COPY.quantityLabel}
        </label>
        <div className="flex min-w-0 items-center gap-2">
          <input
            id={inputId}
            type="number"
            inputMode="numeric"
            min="1"
            max={publication.stock ?? undefined}
            value={quantity}
            disabled={isOutOfStock}
            onChange={handleQuantityChange}
            className="h-11 w-20 shrink-0 rounded-xl border-2 border-border bg-card px-3 text-base text-card-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50"
          />
          <button
            type="button"
            aria-busy={isPending}
            disabled={isOutOfStock || isPending}
            onClick={() => {
              void handleAdd();
            }}
            className={ACTION_BUTTON_CLASS}
          >
            {CART_COPY.addToCart}
          </button>
        </div>
      </div>

      {isOutOfStock ? (
        <p className="min-w-0 break-words text-sm font-semibold text-muted-foreground">
          {CART_COPY.outOfStockMessage}
        </p>
      ) : null}

      <span aria-live="polite" aria-atomic="true" className="sr-only">
        {successMessage}
      </span>
      {error !== null ? (
        <span role="alert" className="sr-only">
          {error}
        </span>
      ) : null}
    </div>
  );
}
