import { Search } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { getPublications } from '../../../shared/api/catalog/get-publications/get-publications';
import type { Publication } from '../../../shared/api/catalog/types';
import type { OrderItem } from '../../../shared/api/orders/types';
import { formatPrice } from '../../../shared/lib/format-price/format-price';
import { formatStockLabel } from '../../../shared/lib/format-stock-label/format-stock-label';
import { ORDER_DETAIL_COPY } from '../constants';

type OrderProductPickerProps = {
  sellerAccountId: string;
  existingProductIds: string[];
  onSelect: (item: OrderItem) => void;
  onClose: () => void;
};

const DEBOUNCE_MS = 250;
const PAGE_SIZE = 12;

type PickerStatus = 'loading' | 'error' | 'empty' | 'ready';

const BUTTON_CLASS =
  'inline-flex min-h-11 cursor-pointer items-center justify-center rounded-xl border-2 border-border px-3 text-sm font-bold text-card-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-60';
const PRIMARY_BUTTON_CLASS =
  'inline-flex min-h-11 cursor-pointer items-center justify-center rounded-xl bg-primary px-4 text-sm font-bold text-on-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-60';

function buildOrderItem(publication: Publication): OrderItem {
  return {
    productId: publication.id,
    name: publication.name,
    unitPrice: publication.price,
    currency: publication.currency,
    quantity: 1,
    stock: publication.stock,
  };
}

export function OrderProductPicker({
  sellerAccountId,
  existingProductIds,
  onSelect,
  onClose,
}: OrderProductPickerProps) {
  const searchId = useId();
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [publications, setPublications] = useState<Publication[]>([]);
  const [status, setStatus] = useState<PickerStatus>('loading');
  const [retryCount, setRetryCount] = useState(0);
  const requestIdRef = useRef(0);

  useEffect(() => {
    const timeout = setTimeout(() => {
      setDebouncedQuery(query);
    }, DEBOUNCE_MS);

    return () => {
      clearTimeout(timeout);
    };
  }, [query]);

  useEffect(() => {
    const controller = new AbortController();
    const requestId = requestIdRef.current + 1;

    requestIdRef.current = requestId;

    async function loadPublications() {
      setStatus('loading');

      try {
        const response = await getPublications({
          sellerAccountId,
          name: debouncedQuery,
          page: 1,
          size: PAGE_SIZE,
          signal: controller.signal,
        });

        if (controller.signal.aborted || requestId !== requestIdRef.current) {
          return;
        }

        setPublications(response.items);
        setStatus(response.items.length === 0 ? 'empty' : 'ready');
      } catch {
        if (controller.signal.aborted || requestId !== requestIdRef.current) {
          return;
        }

        setPublications([]);
        setStatus('error');
      }
    }

    void loadPublications();

    return () => {
      controller.abort();
    };
  }, [debouncedQuery, retryCount, sellerAccountId]);

  function handleQueryChange(value: string) {
    requestIdRef.current += 1;
    setQuery(value);
    setStatus('loading');
  }

  function handleRetry() {
    setRetryCount((current) => current + 1);
  }

  function handleSelect(publication: Publication) {
    const alreadyAdded = existingProductIds.includes(publication.id);
    const noStock = publication.stock !== null && publication.stock <= 0;

    if (alreadyAdded || noStock) {
      return;
    }

    onSelect(buildOrderItem(publication));
  }

  return (
    <section
      aria-label={ORDER_DETAIL_COPY.pickerTitle}
      className="flex min-w-0 flex-col gap-3 rounded-2xl border-2 border-border bg-card p-4 text-card-foreground"
    >
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-lg font-bold break-words">
          {ORDER_DETAIL_COPY.pickerTitle}
        </h2>
        <button type="button" onClick={onClose} className={BUTTON_CLASS}>
          {ORDER_DETAIL_COPY.pickerClose}
        </button>
      </div>

      <div className="flex min-w-0 flex-col gap-1">
        <label
          htmlFor={searchId}
          className="text-xs font-semibold break-words text-card-foreground"
        >
          {ORDER_DETAIL_COPY.pickerSearchLabel}
        </label>
        <div className="flex min-w-0 items-center gap-2">
          <Search aria-hidden="true" className="size-4 shrink-0 text-card-muted-foreground" />
          <input
            id={searchId}
            type="search"
            value={query}
            placeholder={ORDER_DETAIL_COPY.pickerSearchPlaceholder}
            onChange={(event) => handleQueryChange(event.target.value)}
            className="min-h-11 w-full min-w-0 rounded-xl border-2 border-border bg-background px-3 text-sm text-card-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          />
        </div>
      </div>

      {status === 'loading' ? (
        <p role="status" className="text-sm font-semibold text-card-muted-foreground">
          {ORDER_DETAIL_COPY.pickerLoading}
        </p>
      ) : null}

      {status === 'error' ? (
        <div role="alert" className="flex flex-col items-start gap-2">
          <p className="text-sm font-semibold text-destructive">
            {ORDER_DETAIL_COPY.pickerError}
          </p>
          <button type="button" onClick={handleRetry} className={BUTTON_CLASS}>
            {ORDER_DETAIL_COPY.retry}
          </button>
        </div>
      ) : null}

      {status === 'empty' ? (
        <p className="text-sm font-semibold text-card-muted-foreground">
          {ORDER_DETAIL_COPY.pickerEmpty}
        </p>
      ) : null}

      {status === 'ready' ? (
        <ul role="list" className="flex min-w-0 flex-col divide-y divide-separator/60">
          {publications.map((publication) => {
            const alreadyAdded = existingProductIds.includes(publication.id);
            const noStock = publication.stock !== null && publication.stock <= 0;
            const isDisabled = alreadyAdded || noStock;
            const actionLabel = alreadyAdded
              ? ORDER_DETAIL_COPY.pickerAlreadyAdded
              : noStock
                ? ORDER_DETAIL_COPY.pickerNoStock
                : ORDER_DETAIL_COPY.pickerAdd;

            return (
              <li
                key={publication.id}
                className="flex min-w-0 flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 flex-col gap-0.5">
                  <p className="min-w-0 break-words text-sm font-bold">
                    {publication.name}
                  </p>
                  <p className="min-w-0 break-words text-xs font-semibold text-card-muted-foreground">
                    {ORDER_DETAIL_COPY.pickerPrice}:{' '}
                    {formatPrice(publication.price, publication.currency)}
                  </p>
                  <p className="min-w-0 break-words text-xs font-semibold text-card-muted-foreground">
                    {ORDER_DETAIL_COPY.pickerStock}: {formatStockLabel(publication.stock)}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label={`${actionLabel} ${publication.name}`}
                  disabled={isDisabled}
                  onClick={() => handleSelect(publication)}
                  className={PRIMARY_BUTTON_CLASS}
                >
                  {actionLabel}
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </section>
  );
}
