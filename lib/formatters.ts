import { format } from 'date-fns';
import { enUS, nl, pt, uk } from 'date-fns/locale';
import { useLocale } from 'next-intl';
import type { Locale } from '@/i18n/routing';
import { fromDateKey } from './commonUtils';
import type { CalcEntry, DateKey, ShiftTimes } from './types';

// Shared (client & server) locale-aware formatting.
// Use useFormatters() in components, getFormatters() (lib/serverUtils.ts) in async Server Components.

const DATE_LOCALES = { en: enUS, nl, uk, pt } as const;
const NUMBER_LOCALES = { en: 'en-GB', nl: 'nl-NL', uk: 'uk-UA', pt: 'pt-PT' } as const;
/** Dutch abbreviates weekdays to 2 letters ("di", not date-fns' "din") */
const localizePattern = (locale: Locale, pattern: string) =>
  locale === 'nl' ? pattern.replace(/(?<!E)EEE(?!E)/, 'EEEEEE') : pattern;
const UNITS = {
  en: { hour: 'h', breakOf: (minutes: number) => `${minutes} min break` },
  nl: { hour: 'u', breakOf: (minutes: number) => `${minutes} min pauze` },
  uk: { hour: 'год', breakOf: (minutes: number) => `перерва ${minutes} хв` },
  pt: { hour: 'h', breakOf: (minutes: number) => `pausa de ${minutes} min` },
} as const;

export type Formatters = ReturnType<typeof createFormatters>;

const formattersCache = new Map<Locale, Formatters>();

/** Locale-aware formatters, for Client Components and non-async Server Components */
export function useFormatters(): Formatters {
  return getFormattersFor(useLocale());
}

/** Locale-aware formatters for a known locale (cached per locale) */
export function getFormattersFor(locale: Locale): Formatters {
  if (!formattersCache.has(locale)) formattersCache.set(locale, createFormatters(locale));
  return formattersCache.get(locale)!;
}

function createFormatters(locale: Locale) {
  const dateLocale = DATE_LOCALES[locale];
  const units = UNITS[locale];
  const currencyFormatter = new Intl.NumberFormat(NUMBER_LOCALES[locale], { style: 'currency', currency: 'EUR' });
  const numberFormatter = new Intl.NumberFormat(NUMBER_LOCALES[locale], { maximumFractionDigits: 2 });

  /** Format an amount in cents as euros, e.g. 1250 -> "€12.50" / "€ 12,50" */
  const cents = (amount: number) => currencyFormatter.format(amount / 100);

  /** Format a number with up to 2 decimals, e.g. 3.5 -> "3.5" / "3,5" */
  const number = (value: number) => numberFormatter.format(value);

  /** Format hours, e.g. 3.5 -> "3.5 h" / "3,5 u" */
  const hours = (value: number) => `${number(value)} ${units.hour}`;

  /** Format a shift length, e.g. 4.5 -> "4 h 30 min" */
  function shiftDuration(value: number) {
    const totalMinutes = Math.round(value * 60);
    const wholeHours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    if (!wholeHours) return `${minutes} min`;
    return minutes ? `${wholeHours} ${units.hour} ${minutes} min` : `${wholeHours} ${units.hour}`;
  }

  /**
   * Format the hours of an entry, with its start & end time when known
   * @example "09:00–13:30 (4.5 h)", "09:00–17:00, 30 min break (7.5 h)", "4 h"
   */
  function entryHours(entry: Pick<CalcEntry, 'hours'> & ShiftTimes) {
    const total = hours(entry.hours ?? 0);
    if (!entry.startTime || !entry.endTime) return total;
    const pause = entry.breakMinutes ? `, ${units.breakOf(entry.breakMinutes)}` : '';
    return `${entry.startTime}–${entry.endTime}${pause} (${total})`;
  }

  /** Format a date, e.g. "Tue 8 Dec" / "di 8 dec" */
  const date = (value: Date, pattern = 'EEE d MMM') =>
    format(value, localizePattern(locale, pattern), { locale: dateLocale });

  /** Format a date key, e.g. "2026-12-08" -> "Tue 8 Dec" */
  const dateKey = (key: DateKey, pattern = 'EEE d MMM') => date(fromDateKey(key), pattern);

  /** Format a short date range, e.g. "7 – 13 Dec" or "28 Dec – 3 Jan" */
  const shortRange = (from: DateKey, to: DateKey) =>
    `${dateKey(from, from.slice(0, 7) === to.slice(0, 7) ? 'd' : 'd MMM')} – ${dateKey(to, 'd MMM')}`;

  /** Format a period, e.g. "Mon 1 Dec – Sun 7 Dec 2026" */
  function period(from: DateKey, to: DateKey) {
    if (from === to) return dateKey(from, 'EEE d MMM yyyy');
    const sameYear = from.slice(0, 4) === to.slice(0, 4);
    return `${dateKey(from, sameYear ? 'EEE d MMM' : 'EEE d MMM yyyy')} – ${dateKey(to, 'EEE d MMM yyyy')}`;
  }

  return { locale, cents, number, hours, shiftDuration, entryHours, date, dateKey, shortRange, period };
}
