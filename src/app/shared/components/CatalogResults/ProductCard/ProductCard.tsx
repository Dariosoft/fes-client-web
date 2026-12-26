import { ImageOff } from 'lucide-react';
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import type { PublicShop } from '../../../api/account/types';
import type { Publication } from '../../../api/catalog/types';
import { QuickAddButton } from '../../Cart/ui/QuickAddButton';
import { ProductImageCarousel } from '../../ProductImageCarousel/ProductImageCarousel';
import type { CatalogLocation } from '../../../lib/catalog-location/catalog-location';
import { formatPrice } from '../../../lib/format-price/format-price';
import {
  buildProductRef,
  buildPublicationPath,
  buildShopPublicationPath,
} from '../../../lib/storefront-urls/storefront-urls';
import { CATALOG_RESULTS_COPY } from '../constants';

type ProductCardProps = {
  product: Publication;
  from: CatalogLocation;
  shop?: PublicShop | null;
};

function activateWithSpace(event: KeyboardEvent<HTMLAnchorElement>) {
  if (event.key !== ' ') {
    return;
  }

  event.preventDefault();
  event.currentTarget.click();
}

const SCROLL_PIXELS_PER_SECOND = 60;

const NAME_FADE_CLASS =
  '[mask-image:linear-gradient(to_right,#000_calc(100%-1.5rem),transparent)]';

export function ProductCard({ product, from, shop = null }: ProductCardProps) {
  const titleId = useId();
  const nameRef = useRef<HTMLSpanElement>(null);
  const [nameOffset, setNameOffset] = useState(0);
  const [revealsName, setRevealsName] = useState(false);

  useEffect(() => {
    const text = nameRef.current;
    const container = text?.parentElement;

    if (!text || !container) {
      return;
    }

    const measure = () => {
      const overflow = text.getBoundingClientRect().width - container.clientWidth;
      setNameOffset(overflow > 0.5 ? -overflow : 0);
    };

    measure();

    if (typeof ResizeObserver === 'undefined') {
      return;
    }

    const observer = new ResizeObserver(measure);
    observer.observe(container);
    observer.observe(text);

    return () => {
      observer.disconnect();
    };
  }, [product.name]);

  const isClipped = nameOffset !== 0;
  const scrollSeconds = Math.max(1, Math.abs(nameOffset) / SCROLL_PIXELS_PER_SECOND);
  const productRef = buildProductRef(product);
  const productHref =
    from.shopSlug === null
      ? buildPublicationPath(productRef)
      : buildShopPublicationPath(from.shopSlug, productRef);

  return (
    <article
      aria-labelledby={titleId}
      onMouseEnter={() => setRevealsName(true)}
      onMouseLeave={() => setRevealsName(false)}
      className="relative flex h-full flex-col gap-2 rounded-2xl border-2 border-border bg-card p-2 transition-colors duration-200 ease-out hover:border-highlight motion-reduce:transition-none sm:gap-3 sm:p-3"
    >
      <div className="relative">
        {product.images.length > 0 ? (
          <ProductImageCarousel
            images={product.images}
            productName={product.name}
            fit="contain"
            counterPosition="top-left"
          />
        ) : (
          <div className="flex aspect-square w-full flex-col items-center justify-center gap-2 overflow-hidden rounded-xl bg-card text-card-muted-foreground">
            <ImageOff aria-hidden="true" className="size-10" />
            <span className="sr-only">{CATALOG_RESULTS_COPY.missingImage}</span>
          </div>
        )}
        <QuickAddButton product={product} shop={shop} />
      </div>

      <h2
        id={titleId}
        className={`overflow-hidden font-display text-sm font-semibold whitespace-nowrap text-card-foreground sm:text-base ${
          isClipped && !revealsName ? NAME_FADE_CLASS : ''
        }`}
      >
        <span
          ref={nameRef}
          className="inline-block whitespace-nowrap motion-reduce:transition-none"
          style={{
            transform: `translateX(${String(revealsName ? nameOffset : 0)}px)`,
            transitionProperty: 'transform',
            transitionDuration: revealsName ? `${String(scrollSeconds)}s` : '250ms',
            transitionTimingFunction: revealsName ? 'linear' : 'ease-out',
          }}
        >
          {product.name}
        </span>
      </h2>

      <div className="mt-auto flex min-w-0 items-center justify-between gap-2">
        <p className="min-w-0 font-display text-base font-bold whitespace-nowrap text-card-foreground">
          {formatPrice(product.price, product.currency)}
        </p>
      </div>

      <Link
        to={productHref}
        state={{ from }}
        aria-label={`Ver ${product.name}`}
        onKeyDown={activateWithSpace}
        className="absolute inset-0 z-10 rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      />
    </article>
  );
}
