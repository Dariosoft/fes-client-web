import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import type { ProductImage } from '../../api/catalog/types';
import { buildCarouselPosition, PRODUCT_IMAGE_CAROUSEL_COPY } from './constants';

type ProductImageCounterPosition = 'top-left' | 'bottom-right';

type ProductImageCarouselProps = {
  images: ProductImage[];
  productName: string;
  fit?: 'cover' | 'contain';
  counterPosition?: ProductImageCounterPosition;
};

const COUNTER_POSITION_CLASS: Record<ProductImageCounterPosition, string> = {
  'top-left': 'top-1 left-1',
  'bottom-right': 'right-1 bottom-1',
};

export function ProductImageCarousel({
  images,
  productName,
  fit = 'cover',
  counterPosition = 'bottom-right',
}: ProductImageCarouselProps) {
  const [index, setIndex] = useState(0);
  const hasMultipleImages = images.length > 1;

  function showPrevious() {
    setIndex((current) => (current === 0 ? images.length - 1 : current - 1));
  }

  function showNext() {
    setIndex((current) => (current === images.length - 1 ? 0 : current + 1));
  }

  return (
    <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-muted">
      <img
        className={`size-full ${fit === 'contain' ? 'object-contain' : 'object-cover'}`}
        src={images[index].url}
        alt={hasMultipleImages ? `${productName} — ${String(index + 1)}` : productName}
        loading="lazy"
        decoding="async"
      />

      {hasMultipleImages ? (
        <>
          <button
            type="button"
            aria-label={PRODUCT_IMAGE_CAROUSEL_COPY.previousImage}
            onClick={showPrevious}
            className="group absolute top-1/2 left-1 z-20 flex size-11 -translate-y-1/2 items-center justify-start rounded-full text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <span className="flex size-7 items-center justify-center rounded-full bg-card/75 shadow-sm backdrop-blur-[2px] transition-colors group-hover:bg-card motion-reduce:transition-none">
              <ChevronLeft aria-hidden="true" className="size-3.5" />
            </span>
          </button>

          <button
            type="button"
            aria-label={PRODUCT_IMAGE_CAROUSEL_COPY.nextImage}
            onClick={showNext}
            className="group absolute top-1/2 right-1 z-20 flex size-11 -translate-y-1/2 items-center justify-end rounded-full text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <span className="flex size-7 items-center justify-center rounded-full bg-card/75 shadow-sm backdrop-blur-[2px] transition-colors group-hover:bg-card motion-reduce:transition-none">
              <ChevronRight aria-hidden="true" className="size-3.5" />
            </span>
          </button>

          <p
            aria-live="polite"
            className={`absolute ${COUNTER_POSITION_CLASS[counterPosition]} rounded-full bg-foreground/80 px-2 py-0.5 font-display text-xs font-semibold text-background`}
          >
            {buildCarouselPosition(index + 1, images.length)}
          </p>
        </>
      ) : null}
    </div>
  );
}
