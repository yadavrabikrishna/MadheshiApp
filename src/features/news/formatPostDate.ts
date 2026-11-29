import { localizeDigits } from '../../i18n/localizeDigits';
import type { Language } from '../../types/preferences';

/** App language -> locale for formatting (internal `np` is the standard `ne-NP`). */
const LOCALES: Record<Language, string> = { en: 'en-US', np: 'ne-NP' };

/**
 * The publication date as a short, readable date in the app language.
 * WordPress sends a site-local time without a zone, so only the calendar date
 * is used and it is formatted as UTC: the day never shifts with the device zone.
 * Returns '' when the value is not a date.
 */
export function formatPostDate(date: string, language: Language): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(date);
  if (!match) {
    return '';
  }
  const [, year, month, day] = match;
  const utc = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
  let text: string;
  try {
    text = new Intl.DateTimeFormat(LOCALES[language], {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
    }).format(utc);
  } catch {
    text = `${year}-${month}-${day}`;
  }
  return localizeDigits(language, text);
}
