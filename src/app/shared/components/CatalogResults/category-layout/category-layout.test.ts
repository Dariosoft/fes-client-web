import { describe, expect, it } from 'vitest';
import {
  buildCategoryCardWidth,
  buildCategoryWidth,
  resolveCategoryColumnSpan,
  resolveCategoryGridColumns,
} from './category-layout';

describe('resolveCategoryGridColumns', () => {
  it('maps viewport widths to the responsive column counts', () => {
    expect(resolveCategoryGridColumns(320)).toBe(2);
    expect(resolveCategoryGridColumns(511)).toBe(2);
    expect(resolveCategoryGridColumns(512)).toBe(3);
    expect(resolveCategoryGridColumns(895)).toBe(3);
    expect(resolveCategoryGridColumns(896)).toBe(6);
    expect(resolveCategoryGridColumns(1440)).toBe(6);
  });
});

describe('resolveCategoryColumnSpan', () => {
  it('fits small categories into the columns their products need', () => {
    expect(resolveCategoryColumnSpan(1, 6)).toBe(1);
    expect(resolveCategoryColumnSpan(3, 6)).toBe(3);
    expect(resolveCategoryColumnSpan(5, 6)).toBe(5);
  });

  it('reduces empty slots for larger categories', () => {
    expect(resolveCategoryColumnSpan(7, 6)).toBe(4);
    expect(resolveCategoryColumnSpan(8, 6)).toBe(4);
    expect(resolveCategoryColumnSpan(9, 6)).toBe(3);
    expect(resolveCategoryColumnSpan(10, 6)).toBe(5);
    expect(resolveCategoryColumnSpan(13, 6)).toBe(5);
  });

  it('adapts spans to medium screens', () => {
    expect(resolveCategoryColumnSpan(1, 3)).toBe(1);
    expect(resolveCategoryColumnSpan(4, 3)).toBe(2);
    expect(resolveCategoryColumnSpan(5, 3)).toBe(3);
    expect(resolveCategoryColumnSpan(7, 3)).toBe(2);
  });

  it('splits the two columns on small screens', () => {
    expect(resolveCategoryColumnSpan(1, 2)).toBe(1);
    expect(resolveCategoryColumnSpan(2, 2)).toBe(2);
    expect(resolveCategoryColumnSpan(5, 2)).toBe(2);
  });
});

describe('buildCategoryWidth', () => {
  it('builds the width expression for a single column', () => {
    expect(buildCategoryWidth(6, 1)).toBe('calc((100% - 40px) / 6 * 1 + 0px)');
  });

  it('adds the internal gaps when spanning several columns', () => {
    expect(buildCategoryWidth(6, 3)).toBe('calc((100% - 40px) / 6 * 3 + 16px)');
  });

  it('clamps spans to the available columns', () => {
    expect(buildCategoryWidth(6, 6)).toBe('calc((100% - 40px) / 6 * 6 + 40px)');
    expect(buildCategoryWidth(2, 9)).toBe('calc((100% - 8px) / 2 * 2 + 8px)');
  });
});

describe('buildCategoryCardWidth', () => {
  it('fills the section width for a single column', () => {
    expect(buildCategoryCardWidth(1)).toBe('100%');
  });

  it('subtracts the chrome and gap share for wider categories', () => {
    expect(buildCategoryCardWidth(2)).toBe('calc(100% / 2 - 10px)');
    expect(buildCategoryCardWidth(3)).toBe('calc(100% / 3 - 13.3333px)');
    expect(buildCategoryCardWidth(4)).toBe('calc(100% / 4 - 15px)');
  });

  it('normalizes invalid spans', () => {
    expect(buildCategoryCardWidth(0)).toBe('100%');
    expect(buildCategoryCardWidth(-2)).toBe('100%');
  });
});
