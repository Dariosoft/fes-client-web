import type { PublicationCategory } from '../../../api/catalog/types';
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

  return (
    <span
      aria-label={`${PUBLICATION_DETAIL_COPY.categoryLabel}: ${category.name}`}
      className={CATEGORY_PILL_CLASS}
    >
      {category.name}
    </span>
  );
}
