import { Minus, Plus, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState, type FocusEvent, type MouseEvent } from 'react';
import type { PublicShop } from '../../../api/account/types';
import type { Publication } from '../../../api/catalog/types';
import type { ShopCart } from '../../../lib/cart/cart-types';
import {
  CART_COPY,
  QUICK_ADD_PILL_AUTO_CLOSE_MS,
  buildDecreaseQuantityLabel,
  buildIncreaseQuantityLabel,
  buildQuickAddLabel,
  buildQuickAddQuantityLabel,
  buildRemoveItemLabel,
} from '../constants';
import { useAddToCart } from '../hooks/use-add-to-cart/use-add-to-cart';
import { useCart } from '../hooks/use-cart/use-cart';
import './QuickAddButton.css';

type QuickAddButtonProps = {
  product: Publication;
  shop?: PublicShop | null;
};

type ProductCartEntry = {
  sellerAccountId: string;
  quantity: number;
};

const ADD_BUTTON_CLASS =
  'inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-background/30 bg-foreground/80 font-display text-xs font-semibold text-background shadow-sm backdrop-blur-[2px] transition duration-200 ease-out hover:bg-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:scale-90 disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none';

const PILL_CLASS =
  'quick-add-pill-in flex items-center gap-0.5 rounded-full border border-background/30 bg-foreground/80 p-1 text-background shadow-sm backdrop-blur-[2px]';

const PILL_BUTTON_CLASS =
  'inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-transparent text-background transition duration-200 ease-out hover:bg-background/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:scale-90 disabled:cursor-not-allowed disabled:opacity-40 motion-reduce:transition-none';

function findProductCartEntry(
  carts: ShopCart[],
  productId: string,
  preferredSellerAccountId: string | null,
): ProductCartEntry | null {
  const cartsWithProduct = carts.filter((cart) =>
    cart.items.some((item) => item.productId === productId),
  );
  const cart =
    cartsWithProduct.find((entry) => entry.sellerAccountId === preferredSellerAccountId) ??
    cartsWithProduct[0];

  if (cart === undefined) {
    return null;
  }

  const item = cart.items.find((entry) => entry.productId === productId);

  if (item === undefined) {
    return null;
  }

  return { sellerAccountId: cart.sellerAccountId, quantity: item.quantity };
}

export function QuickAddButton({ product, shop = null }: QuickAddButtonProps) {
  const { carts, incrementItem, decrementItem, removeItem } = useCart();
  const { addFromCard, isPending, error } = useAddToCart();
  const [didAdd, setDidAdd] = useState(false);
  const [isPillOpen, setIsPillOpen] = useState(false);
  const isMountedRef = useRef(true);
  const rootRef = useRef<HTMLDivElement>(null);
  const pillIncreaseButtonRef = useRef<HTMLButtonElement>(null);
  const cartEntry = findProductCartEntry(
    carts,
    product.id,
    shop?.sellerAccountId ?? null,
  );
  const quantity = cartEntry?.quantity ?? 0;
  const isDisabled = product.stock === 0 || isPending;
  const canIncrease = product.stock === null || quantity < product.stock;
  const successMessage = didAdd && error === null ? CART_COPY.addSuccess : '';

  useEffect(() => {
    isMountedRef.current = true;

    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!isPillOpen) {
      return;
    }

    const autoCloseTimeout = window.setTimeout(() => {
      setIsPillOpen(false);
    }, QUICK_ADD_PILL_AUTO_CLOSE_MS);

    pillIncreaseButtonRef.current?.focus({ preventScroll: true });

    function handlePointerDown(event: PointerEvent) {
      const root = rootRef.current;

      if (root !== null && event.target instanceof Node && !root.contains(event.target)) {
        setIsPillOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        setIsPillOpen(false);
      }
    }

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      window.clearTimeout(autoCloseTimeout);
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isPillOpen, quantity]);

  function stopCardInteraction(event: MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();
  }

  async function handleTriggerClick(event: MouseEvent<HTMLButtonElement>) {
    stopCardInteraction(event);

    if (isDisabled) {
      return;
    }

    if (quantity > 0) {
      setIsPillOpen(true);
      return;
    }

    setDidAdd(false);

    const added = await addFromCard({ product, shop });

    if (isMountedRef.current && added) {
      setDidAdd(true);
      setIsPillOpen(true);
    }
  }

  function handleIncreaseClick(event: MouseEvent<HTMLButtonElement>) {
    stopCardInteraction(event);

    if (cartEntry === null || !canIncrease) {
      return;
    }

    incrementItem(cartEntry.sellerAccountId, product.id);
  }

  function handleDecreaseClick(event: MouseEvent<HTMLButtonElement>) {
    stopCardInteraction(event);

    if (cartEntry === null) {
      return;
    }

    if (quantity <= 1) {
      removeItem(cartEntry.sellerAccountId, product.id);
      setIsPillOpen(false);
      return;
    }

    decrementItem(cartEntry.sellerAccountId, product.id);
  }

  function handleBlur(event: FocusEvent<HTMLDivElement>) {
    const relatedTarget = event.relatedTarget;

    if (
      isPillOpen &&
      !(relatedTarget instanceof Node && rootRef.current?.contains(relatedTarget))
    ) {
      setIsPillOpen(false);
    }
  }

  const triggerLabel =
    quantity > 0
      ? buildQuickAddQuantityLabel(product.name, quantity)
      : buildQuickAddLabel(product.name);

  return (
    <>
      <div
        ref={rootRef}
        onBlur={handleBlur}
        className="absolute right-1 bottom-1 z-20"
      >
        {isPillOpen && quantity > 0 ? (
          <div role="group" aria-label={`${CART_COPY.quantityLabel} de ${product.name}`} className={PILL_CLASS}>
            <button
              type="button"
              aria-label={
                quantity <= 1
                  ? buildRemoveItemLabel(product.name)
                  : buildDecreaseQuantityLabel(product.name)
              }
              onClick={handleDecreaseClick}
              className={PILL_BUTTON_CLASS}
            >
              {quantity <= 1 ? (
                <Trash2 aria-hidden="true" className="size-3.5" />
              ) : (
                <Minus aria-hidden="true" className="size-4" />
              )}
            </button>
            <span
              key={`pill-${String(quantity)}`}
              className="quick-add-pop inline-block min-w-5 px-0.5 text-center font-display text-xs font-semibold"
            >
              {quantity}
            </span>
            <button
              ref={pillIncreaseButtonRef}
              type="button"
              aria-label={buildIncreaseQuantityLabel(product.name)}
              disabled={!canIncrease}
              onClick={handleIncreaseClick}
              className={PILL_BUTTON_CLASS}
            >
              <Plus aria-hidden="true" className="size-4" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            aria-label={triggerLabel}
            aria-busy={isPending}
            disabled={isDisabled}
            onClick={(event) => {
              void handleTriggerClick(event);
            }}
            className={ADD_BUTTON_CLASS}
          >
            {quantity > 0 ? (
              <span
                key={`trigger-${String(quantity)}`}
                aria-hidden="true"
                className="quick-add-pop inline-block"
              >
                {quantity}
              </span>
            ) : (
              <Plus aria-hidden="true" className="size-4" />
            )}
          </button>
        )}
      </div>
      <span aria-live="polite" aria-atomic="true" className="sr-only">
        {successMessage}
      </span>
      {error !== null ? (
        <span role="alert" className="sr-only">
          {error}
        </span>
      ) : null}
    </>
  );
}
