import { useRef, useState } from 'react';
import type { OrderDetail } from '../../../shared/api/orders/types';
import { ORDERS_PERMISSIONS } from '../../../shared/api/orders/constants';
import { postAcceptOrder } from '../../../shared/api/orders/post-accept-order/post-accept-order';
import { postReceiveOrder } from '../../../shared/api/orders/post-receive-order/post-receive-order';
import { postShipOrder } from '../../../shared/api/orders/post-ship-order/post-ship-order';
import { ConfirmDialog } from '../../../shared/components/ConfirmDialog/ConfirmDialog';
import { getOrderErrorMessage } from '../../../shared/lib/order-error-messages/order-error-messages';
import { ORDER_DETAIL_COPY } from '../constants';

type OrderActionsProps = {
  orderId: string;
  detail: OrderDetail;
  hasUnsavedChanges?: boolean;
  hasValidationErrors?: boolean;
  onDetailUpdated: (detail: OrderDetail) => void;
  refreshDetail: () => Promise<OrderDetail>;
};

const ACTION_BUTTON_CLASS =
  'inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-xl bg-primary px-4 font-display font-bold text-on-primary transition duration-200 ease-out hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none';

export function OrderActions({
  orderId,
  detail,
  hasUnsavedChanges = false,
  hasValidationErrors = false,
  onDetailUpdated,
  refreshDetail,
}: OrderActionsProps) {
  const [isActing, setIsActing] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const actingRef = useRef(false);

  const canReceive =
    detail.viewerRole === 'BUYER' &&
    detail.status === 'SHIPPED' &&
    detail.permissions.includes(ORDERS_PERMISSIONS.receive);
  const canAccept =
    detail.viewerRole === 'SELLER' &&
    detail.status === 'PLACED' &&
    detail.permissions.includes(ORDERS_PERMISSIONS.accept);
  const canShip =
    detail.viewerRole === 'SELLER' &&
    detail.status === 'PREPARING' &&
    detail.permissions.includes(ORDERS_PERMISSIONS.ship);
  const isShipBlockedByEdits = hasUnsavedChanges || hasValidationErrors;

  async function runAction(action: () => Promise<OrderDetail | null>) {
    if (actingRef.current) {
      return;
    }

    actingRef.current = true;
    setIsActing(true);
    setActionError(null);

    try {
      const response = await action();
      const updated = response ?? (await refreshDetail());

      onDetailUpdated(updated);
    } catch (error) {
      setActionError(getOrderErrorMessage(error));
    } finally {
      actingRef.current = false;
      setIsActing(false);
    }
  }

  function handleShipRequest() {
    if (isActing || isShipBlockedByEdits) {
      return;
    }

    setIsConfirmOpen(true);
  }

  function handleShipCancel() {
    setIsConfirmOpen(false);
  }

  function handleShipConfirm() {
    setIsConfirmOpen(false);
    void runAction(() => postShipOrder(orderId));
  }

  if (!canReceive && !canAccept && !canShip) {
    return null;
  }

  return (
    <>
      <div className="flex min-w-0 flex-col gap-2">
        {actionError !== null ? (
          <p role="alert" className="text-sm font-semibold text-destructive">
            {actionError}
          </p>
        ) : null}

        {canReceive ? (
          <button
            type="button"
            disabled={isActing}
            aria-busy={isActing}
            onClick={() => {
              void runAction(() => postReceiveOrder(orderId));
            }}
            className={ACTION_BUTTON_CLASS}
          >
            {isActing ? ORDER_DETAIL_COPY.receiving : ORDER_DETAIL_COPY.receive}
          </button>
        ) : null}

        {canAccept ? (
          <button
            type="button"
            disabled={isActing}
            aria-busy={isActing}
            onClick={() => {
              void runAction(() => postAcceptOrder(orderId));
            }}
            className={ACTION_BUTTON_CLASS}
          >
            {isActing ? ORDER_DETAIL_COPY.accepting : ORDER_DETAIL_COPY.accept}
          </button>
        ) : null}

        {canShip ? (
          <>
            {isShipBlockedByEdits ? (
              <p className="text-sm font-semibold text-card-muted-foreground">
                {ORDER_DETAIL_COPY.editsBlockShip}
              </p>
            ) : null}
            <button
              type="button"
              disabled={isActing || isShipBlockedByEdits}
              aria-busy={isActing}
              onClick={handleShipRequest}
              className={ACTION_BUTTON_CLASS}
            >
              {isActing ? ORDER_DETAIL_COPY.shipping : ORDER_DETAIL_COPY.ship}
            </button>
          </>
        ) : null}
      </div>

      <ConfirmDialog
        isOpen={isConfirmOpen}
        title={ORDER_DETAIL_COPY.shipConfirmTitle}
        message={ORDER_DETAIL_COPY.shipConfirmMessage}
        confirmLabel={ORDER_DETAIL_COPY.confirm}
        cancelLabel={ORDER_DETAIL_COPY.cancel}
        onConfirm={handleShipConfirm}
        onCancel={handleShipCancel}
      />
    </>
  );
}
