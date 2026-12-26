import { ChevronDown } from 'lucide-react';
import Packery from 'packery';
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type { PublicShop } from '../../../api/account/types';
import type { CatalogLocation } from '../../../lib/catalog-location/catalog-location';
import { deriveReadableTextColor } from '../../../lib/shop-theme/shop-theme';
import {
  buildCategoryWidth,
  CATEGORY_LAYOUT_GAP_PX,
  resolveCategoryColumnSpan,
  resolveCategoryGridColumns,
  type CategoryGridColumns,
} from '../category-layout/category-layout';
import { ProductGrid } from '../ProductGrid/ProductGrid';
import { splitCategoryGroups } from '../split-category-groups/split-category-groups';
import type { ProductCategoryGroup } from '../group-products-by-category/group-products-by-category';

type ProductCategoryGroupsProps = {
  groups: ProductCategoryGroup[];
  size: number;
  from: CatalogLocation;
  shop?: PublicShop | null;
};

type CategoryGroupSectionProps = {
  group: ProductCategoryGroup;
  isCollapsed: boolean;
  onToggle: () => void;
  size: number;
  from: CatalogLocation;
  shop: PublicShop | null;
  columnSpan: number;
  columns: CategoryGridColumns;
};

const GROUP_BUTTON_CLASS =
  'flex min-h-11 w-full min-w-0 cursor-pointer items-center justify-between gap-2 px-3 py-2 text-left font-display text-base font-semibold transition-colors duration-200 ease-out hover:bg-black/5 focus-visible:outline-none focus-visible:inset-ring-2 focus-visible:inset-ring-ring motion-reduce:transition-none';

function CategoryGroupSection({
  group,
  isCollapsed,
  onToggle,
  size,
  from,
  shop,
  columnSpan,
  columns,
}: CategoryGroupSectionProps) {
  const headingId = useId();
  const panelId = useId();
  const usesDefaultCard = group.backgroundColor === null && group.backgroundColorEnabled;
  const backgroundColor = group.backgroundColorEnabled
    ? (group.backgroundColor ?? 'var(--color-card)')
    : 'var(--color-background)';
  const borderColor = group.borderColorEnabled
    ? (group.borderColor ?? 'var(--color-border)')
    : 'transparent';

  return (
    <section
      data-category-group={group.key}
      aria-labelledby={headingId}
      className="min-w-0 overflow-hidden rounded-2xl border-2"
      style={{
        width: buildCategoryWidth(columns, columnSpan),
        backgroundColor,
        borderColor,
        color: group.backgroundColorEnabled
          ? usesDefaultCard
            ? 'var(--color-card-foreground)'
            : deriveReadableTextColor(backgroundColor)
          : 'var(--color-foreground)',
      }}
    >
      <h2 id={headingId} className="min-w-0">
        <button
          type="button"
          aria-expanded={!isCollapsed}
          aria-controls={panelId}
          onClick={onToggle}
          className={GROUP_BUTTON_CLASS}
        >
          <span className="min-w-0 break-words">{group.name}</span>
          <ChevronDown
            aria-hidden="true"
            className={`size-5 shrink-0 transition-transform duration-200 motion-reduce:transition-none ${
              isCollapsed ? '-rotate-90' : ''
            }`}
          />
        </button>
      </h2>
      <div
        className="grid transition-[grid-template-rows] duration-500 ease-in-out-circ motion-reduce:transition-none"
        style={{ gridTemplateRows: isCollapsed ? '0fr' : '1fr' }}
      >
        <div className="min-h-0 overflow-hidden">
          <div
            id={panelId}
            className="min-w-0 border-t-2 px-1 py-2"
            style={{ borderColor }}
            aria-hidden={isCollapsed ? true : undefined}
            inert={isCollapsed ? true : undefined}
          >
            <ProductGrid
              products={group.products}
              size={size}
              from={from}
              shop={shop}
              columns={columnSpan}
            />
          </div>
        </div>
      </div>
    </section>
  );
}

export function ProductCategoryGroups({
  groups,
  size,
  from,
  shop = null,
}: ProductCategoryGroupsProps) {
  const [collapsedKeys, setCollapsedKeys] = useState<ReadonlySet<string>>(() => new Set());
  const [columns, setColumns] = useState<CategoryGridColumns>(() =>
    resolveCategoryGridColumns(window.innerWidth),
  );
  const containerRef = useRef<HTMLDivElement>(null);
  const packeryRef = useRef<Packery | null>(null);
  const renderedGroups = splitCategoryGroups(groups, columns);
  const groupsKey = renderedGroups
    .map((group) => `${group.key}:${String(Math.min(group.products.length, size))}`)
    .join('|');

  useEffect(() => {
    function handleResize() {
      setColumns(resolveCategoryGridColumns(window.innerWidth));
      packeryRef.current?.layout();
    }

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  useLayoutEffect(() => {
    const container = containerRef.current;

    if (container === null) {
      return;
    }

    const packery = new Packery(container, {
      itemSelector: '[data-category-group]',
      gutter: CATEGORY_LAYOUT_GAP_PX,
      transitionDuration: '0s',
      layoutInstant: true,
      resize: false,
    });
    packeryRef.current = packery;
    const observer =
      typeof ResizeObserver === 'undefined'
        ? null
        : new ResizeObserver(() => {
            packery.layout();
          });

    container.querySelectorAll<HTMLElement>('[data-category-group]').forEach((element) => {
      observer?.observe(element);
    });

    return () => {
      observer?.disconnect();
      packery.destroy();
      packeryRef.current = null;
    };
  }, [groupsKey, columns]);

  function toggleGroup(key: string) {
    setCollapsedKeys((current) => {
      const next = new Set(current);

      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }

      return next;
    });
  }

  if (renderedGroups.length === 0) {
    return null;
  }

  const spanByKey = new Map(
    renderedGroups.map((group) => [
      group.key,
      group.columnSpan ?? resolveCategoryColumnSpan(Math.min(group.products.length, size), columns),
    ]),
  );

  return (
    <div ref={containerRef} className="relative w-full">
      {renderedGroups.map((group) => (
        <CategoryGroupSection
          key={group.key}
          group={group}
          isCollapsed={collapsedKeys.has(group.key)}
          onToggle={() => toggleGroup(group.key)}
          size={size}
          from={from}
          shop={shop}
          columnSpan={spanByKey.get(group.key) ?? 1}
          columns={columns}
        />
      ))}
    </div>
  );
}
