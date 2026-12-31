import { useState } from 'react';
import { getCartTotalsByCurrency } from '../../../lib/cart/cart-operations';
import type { CartItem, ShopCart } from '../../../lib/cart/cart-types';
import { ConfirmDialog } from '../../ConfirmDialog/ConfirmDialog';
import { LeftOverlaySidebar } from '../../LeftOverlaySidebar/LeftOverlaySidebar';
import {
  CART_COPY,
  buildRemoveCartMessage,
  buildRemoveItemMessage,
  buildShopCartTitle,
} from '../constants';
import { useCart } from '../hooks/use-cart/use-cart';
import { CartTotals } from './CartTotals';
import { GlobalCartList } from './GlobalCartList';
import { ShopCartContinueButton } from './ShopCartContinueButton';
import { ShopCartList } from './ShopCartList';

type PendingRemoval =
  | { kind: 'cart'; sellerAccountId: string; shopName: string }
  | {
      kind: 'item';
      sellerAccountId: string;
      productId: string;
      productName: string;
    };

export function CartSidebar() {
  const { carts, target, currentShopName, activeCart, isOpen, openCart, closeCart, removeCart, removeItem } = useCart();
  const [pendingRemoval, setPendingRemoval] = useState<PendingRemoval | null>(null);
  const [announcement, setAnnouncement] = useState('');

  function handleRequestRemoveCart(cart: ShopCart) {
    setPendingRemoval({
      kind: 'cart',
      sellerAccountId: cart.sellerAccountId,
      shopName: cart.shopName,
    });
  }

  function handleRequestRemoveItem(sellerAccountId: string, item: CartItem) {
    setPendingRemoval({
      kind: 'item',
      sellerAccountId,
      productId: item.productId,
      productName: item.name,
    });
  }

  function handleConfirmRemoval() {
    if (pendingRemoval === null) {
      return;
    }

    if (pendingRemoval.kind === 'cart') {
      removeCart(pendingRemoval.sellerAccountId);
      setAnnouncement(CART_COPY.cartRemoved);
    } else {
      removeItem(pendingRemoval.sellerAccountId, pendingRemoval.productId);
      setAnnouncement(CART_COPY.itemRemoved);
    }

    setPendingRemoval(null);
  }

  function handleCancelRemoval() {
    setPendingRemoval(null);
  }

  const isRemovingCart = pendingRemoval?.kind === 'cart';
  const dialogTitle = isRemovingCart
    ? CART_COPY.removeCartTitle
    : CART_COPY.removeItemTitle;
  const dialogMessage =
    pendingRemoval === null
      ? ''
      : pendingRemoval.kind === 'cart'
        ? buildRemoveCartMessage(pendingRemoval.shopName)
        : buildRemoveItemMessage(pendingRemoval.productName);
  const confirmLabel = isRemovingCart
    ? CART_COPY.removeCartConfirm
    : CART_COPY.removeItemConfirm;
  const title =
    target.mode === 'global'
      ? CART_COPY.globalTitle
      : buildShopCartTitle(currentShopName ?? activeCart?.shopName ?? '');
  const showContinueFooter =
    target.mode === 'shop' && activeCart !== null && activeCart.items.length > 0;
  const footer = showContinueFooter ? (
    <div className="flex min-w-0 flex-col gap-3">
      <CartTotals totals={getCartTotalsByCurrency(activeCart)} />
      <ShopCartContinueButton
        sellerAccountId={activeCart.sellerAccountId}
        onClick={closeCart}
      />
    </div>
  ) : null;

  return (
    <>
      <LeftOverlaySidebar
        isOpen={isOpen}
        onClose={closeCart}
        label={CART_COPY.sidebarLabel}
        title={title}
        closeLabel={CART_COPY.closeLabel}
        side="right"
        isSuspended={pendingRemoval !== null}
        footer={footer}
      >
        {target.mode === 'global' ? (
          <GlobalCartList
            carts={carts}
            openCart={openCart}
            onRemoveRequest={handleRequestRemoveCart}
          />
        ) : (
          <ShopCartList onRemoveRequest={handleRequestRemoveItem} />
        )}
      </LeftOverlaySidebar>

      <p aria-live="polite" aria-atomic="true" className="sr-only">
        {announcement}
      </p>

      <ConfirmDialog
        isOpen={pendingRemoval !== null}
        title={dialogTitle}
        message={dialogMessage}
        confirmLabel={confirmLabel}
        cancelLabel={CART_COPY.cancel}
        onConfirm={handleConfirmRemoval}
        onCancel={handleCancelRemoval}
      />
    </>
  );
}
