import { SELLER_SHOP_COPY } from '../../constants';

type ShopStatusProps = { status: 'loading' } | { status: 'error'; onRetry: () => void };

function ShopStatusLoading() {
  return (
    <div role="status" aria-live="polite" className="w-full">
      <span className="sr-only">{SELLER_SHOP_COPY.loading}</span>
      <div
        aria-hidden="true"
        className="flex flex-col gap-3 rounded-2xl border-2 border-border bg-card p-4"
      >
        <div className="h-6 w-2/3 rounded bg-muted" />
        <div className="h-4 w-1/2 rounded bg-muted" />
        <div className="mt-2 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-6">
          {Array.from({ length: 6 }, (_value, index) => (
            <div key={index} className="aspect-square w-full rounded-xl bg-muted" />
          ))}
        </div>
      </div>
    </div>
  );
}

function ShopStatusError({ onRetry }: { onRetry: () => void }) {
  return (
    <div
      role="alert"
      className="rounded-2xl border-2 border-destructive bg-card px-6 py-12 text-center"
    >
      <p className="font-display text-lg font-semibold text-card-foreground">{SELLER_SHOP_COPY.error}</p>
      <button
        type="button"
        className="mt-4 inline-flex min-h-11 cursor-pointer items-center justify-center rounded-xl bg-primary px-5 font-bold text-on-primary transition-colors duration-200 ease-out hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"
        onClick={onRetry}
      >
        {SELLER_SHOP_COPY.retry}
      </button>
    </div>
  );
}

export function ShopStatus(props: ShopStatusProps) {
  if (props.status === 'error') {
    return <ShopStatusError onRetry={props.onRetry} />;
  }

  return <ShopStatusLoading />;
}
