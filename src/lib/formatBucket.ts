/**
 * Formats a timeline bucket key from the Worker. Hour keys are instants and are
 * shown in local time; day keys are calendar dates and are never shifted.
 */
export function formatBucket(key: string, locale: string, timeZone?: string): string {
  const isHour = /^\d{4}-\d{2}-\d{2}T\d{2}:00:00Z$/.test(key);
  const isDay = /^\d{4}-\d{2}-\d{2}$/.test(key);
  if (!isHour && !isDay) return key;

  const date = new Date(isDay ? `${key}T00:00:00Z` : key);
  if (Number.isNaN(date.getTime())) return key;

  return new Intl.DateTimeFormat(
    locale,
    isHour
      ? { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone }
      : { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' },
  ).format(date);
}
