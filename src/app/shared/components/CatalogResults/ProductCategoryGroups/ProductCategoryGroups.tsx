import { ChevronDown } from 'lucide-react';
import { useId, useState } from 'react';
import type { CatalogLocation } from '../../../lib/catalog-location/catalog-location';
import { ProductGrid } from '../ProductGrid/ProductGrid';
import type { ProductCategoryGroup } from '../group-products-by-category/group-products-by-category';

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
  'flex min-h-11 w-full min-w-0 cursor-pointer items-center justify-between gap-2 rounded-xl border-2 border-border bg-card px-3 py-2 text-left font-display text-base font-semibold text-foreground transition-colors duration-200 ease-out hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none sm:text-lg';

function CategoryGroupSection({
  group,
  isCollapsed,
  onToggle,
  size,
  from,
}: CategoryGroupSectionProps) {
  const headingId = useId();
  const panelId = useId();

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-4">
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
      <div id={panelId} hidden={isCollapsed}>
        <ProductGrid products={group.products} size={size} from={from} />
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
