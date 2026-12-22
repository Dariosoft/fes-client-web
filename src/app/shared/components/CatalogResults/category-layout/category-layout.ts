export const CATEGORY_LAYOUT_GAP_PX = 8;
export const CATEGORY_SECTION_CHROME_PX = 12;

export type CategoryGridColumns = 2 | 3 | 6;

export function resolveCategoryGridColumns(viewportWidth: number): CategoryGridColumns {
  if (viewportWidth >= 896) {
    return 6;
  }

  if (viewportWidth >= 768) {
    return 3;
  }

  return 2;
}

export function resolveCategoryColumnSpan(
  productCount: number,
  columns: CategoryGridColumns,
): number {
  const count = Math.max(1, productCount);

  if (columns === 2) {
    return Math.min(count, columns);
  }

  const minSpan = Math.min(count, Math.max(2, Math.ceil(columns / 2)));
  let bestSpan = minSpan;
  let bestWaste = Number.POSITIVE_INFINITY;

  for (let span = minSpan; span <= columns; span += 1) {
    const waste = Math.ceil(count / span) * span - count;

    if (waste < bestWaste || (waste === bestWaste && span > bestSpan)) {
      bestSpan = span;
      bestWaste = waste;
    }
  }

  return bestSpan;
}

export function buildCategoryWidth(
  columns: CategoryGridColumns,
  span: number,
  gapPx = CATEGORY_LAYOUT_GAP_PX,
): string {
  const clampedSpan = Math.min(Math.max(1, span), columns);
  const totalGap = (columns - 1) * gapPx;
  const spanGap = (clampedSpan - 1) * gapPx;

  return `calc((100% - ${String(totalGap)}px) / ${String(columns)} * ${String(clampedSpan)} + ${String(spanGap)}px)`;
}

export function buildCategoryCardWidth(
  span: number,
  chromePx = CATEGORY_SECTION_CHROME_PX,
  gapPx = CATEGORY_LAYOUT_GAP_PX,
): string {
  const clampedSpan = Math.max(1, Math.round(span));

  if (clampedSpan === 1) {
    return '100%';
  }

  const cardOffset = Number(
    (((clampedSpan - 1) * (chromePx + gapPx)) / clampedSpan).toFixed(4),
  );

  return `calc(100% / ${String(clampedSpan)} - ${String(cardOffset)}px)`;
}
