import { LOCALE } from './money';

const dateFormatter = new Intl.DateTimeFormat(LOCALE, { dateStyle: 'medium', timeZone: 'UTC' });

/** Formats an ISO timestamp as a date in the app locale (e.g. "1 Dec 2026"). */
export function formatDate(iso: string): string {
  return dateFormatter.format(new Date(iso));
}
