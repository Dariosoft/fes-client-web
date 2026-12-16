export type CatalogEmptyCopy = {
  title: string;
  hint: string;
};

export const CATALOG_RESULTS_COPY = {
  missingImage: 'Sin imagen',
  loading: 'Cargando productos…',
  emptySearchHint: 'Probá con otro nombre o revisá la ortografía.',
  error: 'No pudimos cargar los productos. Revisá tu conexión e intentá de nuevo.',
  retry: 'Reintentar',
  pageSize: 'Productos por página',
  uncategorizedGroup: 'Sin categoria',
} as const;

export function buildEmptySearchMessage(searchTerm: string): string {
  return `No encontramos productos para “${searchTerm}”.`;
}
