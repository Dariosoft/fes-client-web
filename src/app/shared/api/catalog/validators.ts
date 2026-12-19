import type { ProductImage, PublicationCategory } from './types';

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value !== '';
}

export function hasPublicationIdentity(value: Record<string, unknown>): boolean {
  return isNonEmptyString(value.slug) && isNonEmptyString(value.publicId);
}

export function isProductImage(value: unknown): value is ProductImage {
  return isRecord(value) && isNonEmptyString(value.id) && isNonEmptyString(value.url);
}

function isCategoryOrder(value: unknown): boolean {
  return (
    value === undefined ||
    (typeof value === 'number' && Number.isInteger(value) && value >= 0)
  );
}

function isCategoryColor(value: unknown): boolean {
  return (
    value === undefined ||
    value === null ||
    (typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value))
  );
}

function isCategoryFlag(value: unknown): boolean {
  return value === undefined || value === null || typeof value === 'boolean';
}

function isPublicationCategory(value: unknown): value is PublicationCategory {
  return (
    isRecord(value) &&
    isNonEmptyString(value.id) &&
    isNonEmptyString(value.name) &&
    isCategoryOrder(value.order) &&
    isCategoryColor(value.backgroundColor) &&
    isCategoryColor(value.borderColor) &&
    isCategoryFlag(value.backgroundColorEnabled) &&
    isCategoryFlag(value.borderColorEnabled)
  );
}

export function isCategory(value: unknown): value is PublicationCategory | null {
  return value === null || isPublicationCategory(value);
}
