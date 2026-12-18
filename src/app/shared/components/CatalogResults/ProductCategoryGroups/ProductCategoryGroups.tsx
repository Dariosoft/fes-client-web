import { ChevronDown } from 'lucide-react';
import { useId, useState } from 'react';
import type { CatalogLocation } from '../../../lib/catalog-location/catalog-location';
import { deriveReadableTextColor } from '../../../lib/shop-theme/shop-theme';
import { ProductGrid } from '../ProductGrid/ProductGrid';
import type { ProductCategoryGroup } from '../group-products-by-category/group-products-by-category';

const DEFAULT_CATEGORY_BACKGROUND = '#ffffff';
const DEFAULT_APP_BACKGROUND = '#efece8';

type ProductCategoryGroupsProps = {
  groups: ProductCategoryGroup[];
  size: number;
  from: CatalogLocation;
};

type CategoryGroupSectionProps = {
  group: ProductCategoryGroup;
  isCollapsed: boolean;
  onToggle: () => void;
  size: number;
  from: CatalogLocation;
};

const GROUP_BUTTON_CLASS =
  'flex min-h-11 w-full min-w-0 cursor-pointer items-center justify-between gap-2 px-3 py-2 text-left font-display text-base font-semibold transition-colors duration-200 ease-out hover:bg-black/5 focus-visible:outline-none focus-visible:inset-ring-2 focus-visible:inset-ring-ring motion-reduce:transition-none sm:text-lg';

function CategoryGroupSection({
  group,
  isCollapsed,
  onToggle,
  size,
  from,
}: CategoryGroupSectionProps) {
  const headingId = useId();
  const panelId = useId();
  const backgroundColor = group.backgroundColorEnabled
    ? (group.backgroundColor ?? DEFAULT_CATEGORY_BACKGROUND)
    : DEFAULT_APP_BACKGROUND;
  const borderColor = group.borderColorEnabled
    ? (group.borderColor ?? 'var(--color-border)')
    : DEFAULT_APP_BACKGROUND;

  return (
    <section
      aria-labelledby={headingId}
      className="overflow-hidden rounded-2xl border-2"
      style={{
        backgroundColor,
        borderColor,
        color: deriveReadableTextColor(backgroundColor),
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
            className="border-t-2 p-3 sm:p-4"
            style={{ borderColor }}
            aria-hidden={isCollapsed ? true : undefined}
            inert={isCollapsed ? true : undefined}
          >
            <ProductGrid products={group.products} size={size} from={from} />
          </div>
        </div>
      </div>
    </section>
  );
}

export function ProductCategoryGroups({ groups, size, from }: ProductCategoryGroupsProps) {
  const [collapsedKeys, setCollapsedKeys] = useState<ReadonlySet<string>>(() => new Set());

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

  if (groups.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-col gap-6">
      {groups.map((group) => (
        <CategoryGroupSection
          key={group.key}
          group={group}
          isCollapsed={collapsedKeys.has(group.key)}
          onToggle={() => toggleGroup(group.key)}
          size={size}
          from={from}
        />
      ))}
    </div>
  );
}
