import type { PublicationCategory } from '../../../api/catalog/types';
import { deriveReadableTextColor } from '../../../lib/shop-theme/shop-theme';
import { PUBLICATION_DETAIL_COPY } from '../constants';

type PublicationCategoryPillProps = {
  category: PublicationCategory | null;
};

const CATEGORY_PILL_CLASS =
  'inline-flex w-fit max-w-full min-w-0 items-center rounded-full border-2 border-border bg-muted px-3 py-1 font-display text-xs font-semibold text-foreground whitespace-normal break-words sm:text-sm';
const DEFAULT_APP_BACKGROUND = '#efece8';

export function PublicationCategoryPill({ category }: PublicationCategoryPillProps) {
  if (category === null) {
    return null;
  }

  const backgroundColor =
    category.backgroundColorEnabled === false
      ? DEFAULT_APP_BACKGROUND
      : (category.backgroundColor ?? undefined);
  const borderColor =
    category.borderColorEnabled === false
      ? DEFAULT_APP_BACKGROUND
      : (category.borderColor ?? undefined);
  const style =
    backgroundColor !== undefined || borderColor !== undefined
      ? {
          backgroundColor,
          borderColor,
          color:
            backgroundColor !== undefined ? deriveReadableTextColor(backgroundColor) : undefined,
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
