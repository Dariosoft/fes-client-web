import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { ORDERS_PERMISSIONS } from '../../shared/api/orders/constants';
import type { OrderDetail as OrderDetailModel } from '../../shared/api/orders/types';
import { ExclusivityFlyer } from './components/ExclusivityFlyer';
import { OrderActions } from './components/OrderActions';
import { OrderHeader } from './components/OrderHeader';
import { OrderItemsEditor } from './components/OrderItemsEditor';
import { OrderProductPicker } from './components/OrderProductPicker';
import { OrderSummarySection } from './components/OrderSummarySection';
import { OrderTimeline } from './components/OrderTimeline';
import { ORDER_DETAIL_COPY } from './constants';
import { useOrderDetail } from './hooks/use-order-detail/use-order-detail';
import { useOrderEditing } from './hooks/use-order-editing/use-order-editing';

type OrderDetailContentProps = {
  orderId: string;
  detail: OrderDetailModel;
  onDetailUpdated: (detail: OrderDetailModel) => void;
  refreshDetail: () => Promise<OrderDetailModel>;
};

function OrderDetailContent({
  orderId,
  detail,
  onDetailUpdated,
  refreshDetail,
}: OrderDetailContentProps) {
  const editing = useOrderEditing({ orderId, detail, onDetailUpdated, refreshDetail });
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const canEditItems =
    detail.viewerRole === 'SELLER' &&
    detail.status === 'PREPARING' &&
    detail.permissions.includes(ORDERS_PERMISSIONS.editItems);

  return (
    <section
      aria-label={`${ORDER_DETAIL_COPY.orderLabel} ${detail.id}`}
      className="mx-auto flex w-full max-w-3xl min-w-0 flex-col gap-4 px-4 py-6 md:py-10"
    >
      <OrderHeader detail={detail} />
      <OrderSummarySection detail={detail} />
      <OrderTimeline timeline={detail.timeline} />
      <ExclusivityFlyer viewerRole={detail.viewerRole} />

      {canEditItems ? (
        <>
          <OrderItemsEditor
            items={editing.draftItems}
            quantityInputs={editing.quantityInputs}
            quantityErrors={editing.quantityErrors}
            canRemoveItem={editing.canRemoveItem}
            hasUnsavedChanges={editing.hasUnsavedChanges}
            hasValidationErrors={editing.hasValidationErrors}
            isSaving={editing.isSaving}
            saveError={editing.saveError}
            onQuantityChange={editing.changeQuantityInput}
            onRemoveItem={editing.removeItem}
            onOpenProductPicker={() => setIsPickerOpen(true)}
            onSaveChanges={() => {
              void editing.saveChanges();
            }}
          />
          {isPickerOpen ? (
            <OrderProductPicker
              sellerAccountId={detail.sellerAccountId}
              existingProductIds={editing.draftItems.map((item) => item.productId)}
              onSelect={(item) => {
                editing.addProduct(item);
                setIsPickerOpen(false);
              }}
              onClose={() => setIsPickerOpen(false)}
            />
          ) : null}
        </>
      ) : null}

      <OrderActions
        orderId={orderId}
        detail={detail}
        hasUnsavedChanges={editing.hasUnsavedChanges}
        hasValidationErrors={editing.hasValidationErrors}
        onDetailUpdated={onDetailUpdated}
        refreshDetail={refreshDetail}
      />
    </section>
  );
}

export function OrderDetail() {
  const params = useParams();
  const orderId = params.orderId ?? '';
  const { detail, status, errorMessage, retry, applyDetail, refreshDetail } =
    useOrderDetail(orderId);

  if (status === 'loading') {
    return (
      <p
        role="status"
        className="mx-auto w-full max-w-3xl px-4 py-10 text-center text-sm font-semibold text-foreground"
      >
        {ORDER_DETAIL_COPY.loading}
      </p>
    );
  }

  if (status === 'error' || detail === null) {
    return (
      <section
        role="alert"
        className="mx-auto flex max-w-md flex-col items-center gap-4 px-4 py-10 text-center"
      >
        <h1 className="font-display text-xl font-bold break-words text-foreground">
          {ORDER_DETAIL_COPY.errorTitle}
        </h1>
        <p className="text-sm font-semibold break-words text-foreground">{errorMessage}</p>
        <button
          type="button"
          onClick={retry}
          className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-xl bg-primary px-4 text-sm font-bold text-on-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          {ORDER_DETAIL_COPY.retry}
        </button>
      </section>
    );
  }

  const detailKey = `${detail.id}|${detail.status}|${detail.items
    .map((item) => `${item.productId}:${item.quantity}`)
    .join(',')}`;

  return (
    <OrderDetailContent
      key={detailKey}
      orderId={orderId}
      detail={detail}
      onDetailUpdated={applyDetail}
      refreshDetail={refreshDetail}
    />
  );
}
