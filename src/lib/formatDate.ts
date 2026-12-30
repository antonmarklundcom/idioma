import type { Locale } from '@/lib/i18n';

const TAGS: Record<Locale, string> = { en: 'en-US', es: 'es-PY', sv: 'sv-SE' };

/**
 * Dates as the learner writes them, on the learner's own clock. Left to itself the server
 * formats in ITS language and time zone, so a Swedish page said "Dec 30, 4:23 PM" - three
 * hours off for someone in Asunción.
 */
function format(
  date: Date,
  locale: Locale,
  timezone: string | null | undefined,
  options: Intl.DateTimeFormatOptions,
): string {
  try {
    return new Intl.DateTimeFormat(TAGS[locale], { ...options, timeZone: timezone ?? undefined }).format(new Date(date));
  } catch {
    // An unknown time zone name must not take the page down with it.
    return new Intl.DateTimeFormat(TAGS[locale], options).format(new Date(date));
  }
}

export function formatDay(date: Date, locale: Locale, timezone?: string | null): string {
  return format(date, locale, timezone, { month: 'short', day: 'numeric' });
}

export function formatDateTime(date: Date, locale: Locale, timezone?: string | null): string {
  return format(date, locale, timezone, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}
