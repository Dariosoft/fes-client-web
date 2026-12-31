import { useEffect, useState } from 'react';
import { getPurchases } from '../../shared/api/orders/get-purchases/get-purchases';
import type { OrderSummary } from '../../shared/api/orders/types';
import { getOrderErrorMessage } from '../../shared/lib/order-error-messages/order-error-messages';
import { PurchaseCard } from './components/PurchaseCard';
import { PURCHASES_COPY } from './constants';

type LoadStatus = 'loading' | 'error' | 'ready';

export function Purchases() {
  const [purchases, setPurchases] = useState<OrderSummary[]>([]);
  const [status, setStatus] = useState<LoadStatus>('loading');
  const [errorMessage, setErrorMessage] = useState('');
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadPurchases() {
      setStatus('loading');
      setErrorMessage('');

      try {
        const loaded = await getPurchases({ signal: controller.signal });

        if (controller.signal.aborted) {
          return;
        }

        setPurchases(loaded);
        setStatus('ready');
      } catch (error) {
        if (controller.signal.aborted) {
          return;
        }

        setErrorMessage(getOrderErrorMessage(error));
        setStatus('error');
      }
    }

    void loadPurchases();

    return () => {
      controller.abort();
    };
  }, [loadAttempt]);

  function handleRetry() {
    setLoadAttempt((current) => current + 1);
  }

  return (
    <section
      aria-label={PURCHASES_COPY.title}
      className="mx-auto flex w-full max-w-3xl min-w-0 flex-col gap-4 px-4 py-6 md:py-10"
    >
      <h1 className="font-display text-2xl font-bold break-words text-foreground">
        {PURCHASES_COPY.title}
      </h1>

      {status === 'loading' ? (
        <p role="status" className="text-sm font-semibold text-foreground">
          {PURCHASES_COPY.loading}
        </p>
      ) : null}

      {status === 'error' ? (
        <div role="alert" className="flex flex-col items-start gap-2">
          <p className="text-sm font-semibold text-destructive">{errorMessage}</p>
          <button
            type="button"
            onClick={handleRetry}
            className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-xl border-2 border-border px-4 text-sm font-bold text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            {PURCHASES_COPY.retry}
          </button>
        </div>
      ) : null}

      {status === 'ready' && purchases.length === 0 ? (
        <div className="flex min-w-0 flex-col gap-1 rounded-2xl border-2 border-border bg-card p-4 text-card-foreground">
          <h2 className="font-display text-lg font-bold break-words">
            {PURCHASES_COPY.emptyTitle}
          </h2>
          <p className="text-sm break-words text-card-muted-foreground">
            {PURCHASES_COPY.emptyHint}
          </p>
        </div>
      ) : null}

      {status === 'ready' && purchases.length > 0 ? (
        <ul role="list" className="flex min-w-0 flex-col gap-3">
          {purchases.map((purchase) => (
            <li key={purchase.id} className="min-w-0">
              <PurchaseCard purchase={purchase} />
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
