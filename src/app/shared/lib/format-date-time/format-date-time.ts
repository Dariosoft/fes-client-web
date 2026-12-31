const INVALID_DATE_FALLBACK = 'Fecha no disponible';

const DATE_TIME_FORMATTER = new Intl.DateTimeFormat('es', {
  dateStyle: 'short',
  timeStyle: 'short',
});

export function formatDateTime(value: string | number | Date): string {
  const date = value instanceof Date ? value : new Date(value);

  if (Number.isNaN(date.getTime())) {
    return INVALID_DATE_FALLBACK;
  }

  return DATE_TIME_FORMATTER.format(date);
}
