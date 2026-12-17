import type { PublicationCategory } from '../../../api/catalog/types';
import { deriveReadableTextColor } from '../../../lib/shop-theme/shop-theme';
import { PUBLICATION_DETAIL_COPY } from '../constants';

type PublicationCategoryPillProps = {
  category: PublicationCategory | null;
};

const CATEGORY_PILL_CLASS =
  'inline-flex w-fit max-w-full min-w-0 items-center rounded-full border-2 border-border bg-muted px-3 py-1 font-display text-xs font-semibold text-foreground whitespace-normal break-words sm:text-sm';

export function PublicationCategoryPill({ category }: PublicationCategoryPillProps) {
  if (category === null) {
    return null;
  }

  const hasCustomBackground = category.backgroundColor != null;
  const hasCustomBorder = category.borderColor != null;
  const style =
    hasCustomBackground || hasCustomBorder
      ? {
          backgroundColor: category.backgroundColor ?? undefined,
          borderColor: category.borderColor ?? undefined,
          color: hasCustomBackground
            ? deriveReadableTextColor(category.backgroundColor ?? '#ffffff')
            : undefined,
        }
      : undefined;

  return (
    <span
      aria-label={`${PUBLICATION_DETAIL_COPY.categoryLabel}: ${category.name}`}
      className={CATEGORY_PILL_CLASS}
      style={style}
    >
      {category.name}
    </span>
  );
}
