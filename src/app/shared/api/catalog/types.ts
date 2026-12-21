export type ProductImage = {
  id: string;
  url: string;
};

export type PublicationCategory = {
  id: string;
  name: string;
  order?: number;
  backgroundColor?: string | null;
  borderColor?: string | null;
  backgroundColorEnabled?: boolean;
  borderColorEnabled?: boolean;
};

export type Publication = {
  id: string;
  slug: string;
  publicId: string;
  name: string;
  price: number;
  currency: string;
  stock: number | null;
  category: PublicationCategory | null;
  images: ProductImage[];
};

export type PublicationDetail = {
  id: string;
  slug: string;
  publicId: string;
  name: string;
  price: number;
  currency: string;
  stock: number | null;
  description: string | null;
  sellerAccountId: string;
  category: PublicationCategory | null;
  images: ProductImage[];
};

export type PublicationsResponse = {
  items: Publication[];
  page: number;
  size: number;
  totalItems: number;
  totalPages: number;
  hasCategories?: boolean;
};
