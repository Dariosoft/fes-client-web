import { describe, expect, it } from 'vitest';
import { formatDateTime } from './format-date-time';

describe('formatDateTime', () => {
  it('formats a valid ISO date in Spanish', () => {
    const date = new Date(2026, 11, 31, 14, 30);
    const formatted = formatDateTime(date.toISOString());
    const expected = new Intl.DateTimeFormat('es', {
      dateStyle: 'short',
      timeStyle: 'short',
    }).format(date);

    expect(formatted).toBe(expected);
    expect(formatted).toMatch(/\d/);
    expect(formatted).toContain(':');
  });

  it('uses the local timezone of the browser for the given instant', () => {
    const date = new Date(2026, 0, 15, 9, 5);
    const formatted = formatDateTime(date.getTime());

    expect(formatted).toBe(
      new Intl.DateTimeFormat('es', {
        dateStyle: 'short',
        timeStyle: 'short',
      }).format(date),
    );
  });

  it('returns the fallback for invalid date values', () => {
    expect(formatDateTime('not-a-date')).toBe('Fecha no disponible');
    expect(formatDateTime('')).toBe('Fecha no disponible');
    expect(formatDateTime(new Date(Number.NaN))).toBe('Fecha no disponible');
  });
});
