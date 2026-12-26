import type { PublicShop } from '../../../api/account/types';
import type { Publication } from '../../../api/catalog/types';
import type { CatalogLocation } from '../../../lib/catalog-location/catalog-location';
import { buildCategoryCardWidth } from '../category-layout/category-layout';
import { ProductCard } from '../ProductCard/ProductCard';

type ProductGridProps = {
  products: Publication[];
  size: number;
  from: CatalogLocation;
  shop?: PublicShop | null;
  columns?: number;
};

const DEFAULT_GRID_CLASS =
  'grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-6 w-full min-w-0';

export function ProductGrid({
  products,
  size,
  from,
  shop = null,
  columns,
}: ProductGridProps) {
  const pageProducts = products.slice(0, size);
  const columnSpan = columns === undefined ? undefined : Math.max(1, Math.round(columns));
  const gridStyle =
    columnSpan === undefined
      ? undefined
      : {
          gridTemplateColumns: `repeat(${String(columnSpan)}, ${buildCategoryCardWidth(columnSpan)})`,
          justifyContent: 'space-between',
        };

  return (
    <ul
      role="list"
      className={columnSpan === undefined ? DEFAULT_GRID_CLASS : 'grid w-full min-w-0 gap-y-2'}
      style={gridStyle}
    >
      {pageProducts.map((product) => (
        <li key={product.id} className="min-w-0">
          <ProductCard product={product} from={from} shop={shop} />
        </li>
      ))}
    </ul>
  );
}
