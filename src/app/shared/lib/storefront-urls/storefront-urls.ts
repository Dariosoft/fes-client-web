export type ShopIdentity = {
  slug: string;
  publicId: string;
};

export type ProductIdentity = {
  slug: string;
  publicId: string;
};

const UUID_IDENTIFIER_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuidIdentifier(value: string): boolean {
  return UUID_IDENTIFIER_PATTERN.test(value);
}

export function buildShopSlug(shop: ShopIdentity): string {
  return `${shop.slug}-${shop.publicId}`;
}

export function buildProductRef(product: ProductIdentity): string {
  return `${product.slug}-${product.publicId}`;
}

export function buildShopPath(shopSlug: string): string {
  return `/shop/${encodeURIComponent(shopSlug)}`;
}

export function buildShopPublicationPath(shopSlug: string, productRef: string): string {
  return `${buildShopPath(shopSlug)}/publication/${encodeURIComponent(productRef)}`;
}

export function buildPublicationPath(productRef: string): string {
  return `/publication/${encodeURIComponent(productRef)}`;
}

export function isCanonicalShopSlug(received: string, shop: ShopIdentity): boolean {
  return received === buildShopSlug(shop);
}

export function isCanonicalProductRef(received: string, product: ProductIdentity): boolean {
  return received === buildProductRef(product) || received === product.publicId;
}

export function replaceShopSlugInPath(pathname: string, shopSlug: string): string {
  const segments = pathname.split('/');

  if (
    segments[0] !== '' ||
    segments[1] !== 'shop' ||
    segments[2] === undefined ||
    segments[2] === ''
  ) {
    return pathname;
  }

  return ['', 'shop', encodeURIComponent(shopSlug), ...segments.slice(3)].join('/');
}
