import {
  addDays,
  addMonths,
  addWeeks,
  differenceInCalendarWeeks,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  getWeek,
  isValid,
  parse,
  startOfMonth,
  startOfWeek,
  subMonths,
  subWeeks,
} from 'date-fns';
import { ENTRY_TYPES } from '@/models/constants/entryTypes';
import { TIME_REGEX } from '@/models/constants/common';
import { REPORT_INTERVALS } from '@/models/constants/reportIntervals';
import type { CalcEntry, DateKey, EntryData, Period, ReportInterval, SettingsData, ShiftTimes, Totals } from './types';

// Shared (client & server) pure utilities

const currencyFormatter = new Intl.NumberFormat('en-NL', { style: 'currency', currency: 'EUR' });

/**
 * Format an amount in cents as euros, e.g. 1250 -> "€12.50"
 * @param cents {number}
 * @returns {string}
 */
export const formatCents = (cents: number) => currencyFormatter.format(cents / 100);

/**
 * Format cents as a plain decimal string for input fields, e.g. 1250 -> "12.50"
 */
export const centsToInput = (cents: number | null | undefined) => (cents == null ? '' : (cents / 100).toFixed(2));

/**
 * Parse a user entered decimal number, accepting both "," and "." as decimal separator
 * @param input {string} - e.g. "12,5", "1.234,50", "1,234.50", "€ 12"
 * @returns {number | null} - The parsed number or null when invalid
 */
export function parseDecimal(input: FormDataEntryValue | string | null | undefined): number | null {
  if (typeof input !== 'string') return null;
  let value = input.replace(/[€\s]/g, '');
  if (!value) return null;

  const lastComma = value.lastIndexOf(',');
  const lastDot = value.lastIndexOf('.');
  const decimalSeparator = lastComma > lastDot ? ',' : '.';
  const thousandsSeparator = decimalSeparator === ',' ? '.' : ',';

  value = value.replaceAll(thousandsSeparator, '').replace(decimalSeparator, '.');
  if (!/^-?\d*\.?\d+$/.test(value)) return null;

  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

/**
 * Parse a user entered euro amount to cents, e.g. "12,50" -> 1250
 */
export function parseEuroToCents(input: FormDataEntryValue | string | null | undefined): number | null {
  const number = parseDecimal(input);
  return number == null ? null : Math.round(number * 100);
}

/**
 * Parse written durations ("3 hours and 30 minutes"), H:mm, or decimal hours
 */
export function parseHours(input: FormDataEntryValue | string | null | undefined): number | null {
  if (typeof input !== 'string') return null;
  const duration = input.trim();
  const match = duration.match(/^(\d{1,2}):([0-5]\d)$/);
  if (match) return Number(match[1]) + Number(match[2]) / 60;

  const written = duration.match(/^(?:(\d+)\s+hours?(?:\s+and\s+(\d+)\s+minutes?)?|(\d+)\s+minutes?)$/i);
  if (written) {
    const hours = Number(written[1] ?? 0) + Number(written[2] ?? written[3] ?? 0) / 60;
    return Number.isFinite(hours) ? hours : null;
  }

  return parseDecimal(input);
}

/**
 * Format a duration to the nearest minute, e.g. 6.5 -> "6 hours and 30 minutes"
 */
export function formatHours(hours: number): string {
  const totalMinutes = Math.round(hours * 60);
  const wholeHours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  const minutesLabel = `${minutes} minute${sOrNoS(minutes)}`;
  if (!wholeHours) return minutesLabel;
  const hoursLabel = `${wholeHours} hour${sOrNoS(wholeHours)}`;
  return minutes ? `${hoursLabel} and ${minutesLabel}` : hoursLabel;
}

const MINUTES_PER_DAY = 24 * 60;

const timeToMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));

/**
 * Calculate the hours worked between a start and end time (HH:mm), minus a break.
 * An end time at or before the start time means the shift ends the next day.
 * @returns {number | null} - The hours, or null when the times are invalid or nothing is left after the break
 */
export function calcShiftHours(startTime: string, endTime: string, breakMinutes = 0): number | null {
  if (!TIME_REGEX.test(startTime) || !TIME_REGEX.test(endTime)) return null;
  if (!Number.isInteger(breakMinutes) || breakMinutes < 0) return null;

  let minutes = timeToMinutes(endTime) - timeToMinutes(startTime);
  if (minutes <= 0) minutes += MINUTES_PER_DAY;
  minutes -= breakMinutes;
  return minutes > 0 ? minutes / 60 : null;
}

/**
 * Format the hours of an entry, with its start & end time when known
 * @example "09:00–13:30 (4 hours and 30 minutes)", "09:00–17:00, 30-minute break (7 hours and 30 minutes)", "4 hours"
 */
export function formatEntryHours(entry: Pick<CalcEntry, 'hours'> & ShiftTimes) {
  const hours = formatHours(entry.hours ?? 0);
  if (!entry.startTime || !entry.endTime) return hours;
  const pause = entry.breakMinutes ? `, ${entry.breakMinutes}-minute break` : '';
  return `${entry.startTime}–${entry.endTime}${pause} (${hours})`;
}

/**
 * Return "s" for plural counts
 */
export const sOrNoS = (count: number) => (count === 1 ? '' : 's');

/* -------------------------------------------------------------------------- */
/*                                  Accounts                                  */
/* -------------------------------------------------------------------------- */

export const PASSWORD_MIN_LENGTH = 8;
const PASSWORD_MAX_LENGTH = 128;

/** Check if a string looks like an email address */
export const isEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

/**
 * Validate a new password
 * @param password {string}
 * @param confirmation {string} - The repeated password
 * @returns {string | null} - An error message, or null when the password is valid
 */
export function getPasswordError(password: string, confirmation: string): string | null {
  if (password.length < PASSWORD_MIN_LENGTH) return `Your password needs at least ${PASSWORD_MIN_LENGTH} characters`;
  if (password.length > PASSWORD_MAX_LENGTH)
    return `Your password can't be longer than ${PASSWORD_MAX_LENGTH} characters`;
  if (password !== confirmation) return "The passwords don't match";
  return null;
}

/* -------------------------------------------------------------------------- */
/*                                    Dates                                   */
/* -------------------------------------------------------------------------- */

export const DATE_KEY_FORMAT = 'yyyy-MM-dd';
export const MONTH_KEY_FORMAT = 'yyyy-MM';
/** Fixed reference date for parsing complete keys (avoids reading the current time during prerendering) */
const PARSE_REFERENCE_DATE = new Date(2000, 0, 1);
// A fixed reference week keeps biweekly periods aligned regardless of today's date or report history.
const BIWEEKLY_ANCHOR: DateKey = '2026-12-07';

/** Convert a Date to a "YYYY-MM-DD" key (local time) */
export const toDateKey = (date: Date): DateKey => format(date, DATE_KEY_FORMAT);

/** Convert an instant to a date key in the given timezone rather than the runtime's local timezone. */
export function toDateKeyInTimeZone(date: Date, timeZone: string): DateKey {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  return ['year', 'month', 'day'].map((type) => parts.find((part) => part.type === type)?.value).join('-');
}

/** Convert a "YYYY-MM-DD" key to a local Date */
export const fromDateKey = (key: DateKey) => parse(key, DATE_KEY_FORMAT, PARSE_REFERENCE_DATE);

/** Check if a string is a valid "YYYY-MM-DD" key */
export const isDateKey = (key: unknown): key is DateKey =>
  typeof key === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(key) && isValid(fromDateKey(key));

/** Check if a string is a valid "YYYY-MM" key */
export const isMonthKey = (key: unknown): key is string =>
  typeof key === 'string' && /^\d{4}-\d{2}$/.test(key) && isValid(parse(key, MONTH_KEY_FORMAT, PARSE_REFERENCE_DATE));

/** Format a date key for display, e.g. "2026-12-08" -> "Tue 8 Dec" */
export const formatDateKey = (key: DateKey, pattern = 'EEE d MMM') => format(fromDateKey(key), pattern);

/** Week number: ISO weeks when weeks start on Monday, US-style weeks when they start on Sunday */
export const getWeekNumber = (key: DateKey, weekStartsOn: SettingsData['weekStartsOn']) =>
  getWeek(fromDateKey(key), { weekStartsOn, firstWeekContainsDate: weekStartsOn === 1 ? 4 : 1 });

/** Format a short date range, e.g. "7 – 13 Dec" or "28 Dec – 3 Jan" */
export const formatShortRange = (from: DateKey, to: DateKey) =>
  `${formatDateKey(from, from.slice(0, 7) === to.slice(0, 7) ? 'd' : 'd MMM')} – ${formatDateKey(to, 'd MMM')}`;

/** Format a period for display, e.g. "Mon 1 Dec – Sun 7 Dec 2026" */
export function formatPeriod(from: DateKey, to: DateKey) {
  if (from === to) return formatDateKey(from, 'EEE d MMM yyyy');
  const sameYear = from.slice(0, 4) === to.slice(0, 4);
  return `${formatDateKey(from, sameYear ? 'EEE d MMM' : 'EEE d MMM yyyy')} – ${formatDateKey(to, 'EEE d MMM yyyy')}`;
}

/**
 * Get the visible days of a month grid, including leading/trailing days of adjacent months
 * @param monthKey {string} - "YYYY-MM"
 * @param weekStartsOn {0 | 1} - 0 = Sunday, 1 = Monday
 * @returns {DateKey[][]} - Weeks of date keys
 */
export function getMonthGrid(monthKey: string, weekStartsOn: 0 | 1 = 1): DateKey[][] {
  const month = parse(monthKey, MONTH_KEY_FORMAT, PARSE_REFERENCE_DATE);
  const days = eachDayOfInterval({
    start: startOfWeek(startOfMonth(month), { weekStartsOn }),
    end: endOfWeek(endOfMonth(month), { weekStartsOn }),
  }).map(toDateKey);

  return Array.from({ length: days.length / 7 }, (_, i) => days.slice(i * 7, i * 7 + 7));
}

/** Get the first and last visible date key of a month grid */
export function getMonthGridRange(monthKey: string, weekStartsOn: 0 | 1 = 1) {
  const grid = getMonthGrid(monthKey, weekStartsOn);
  return { from: grid[0][0], to: grid.at(-1)!.at(-1)! };
}

/** Shift a "YYYY-MM" key by a number of months */
export const shiftMonth = (monthKey: string, amount: number) =>
  format(subMonths(parse(monthKey, MONTH_KEY_FORMAT, PARSE_REFERENCE_DATE), -amount), MONTH_KEY_FORMAT);

export type RangePreset = Period & { label: string };

/**
 * Commonly used report ranges relative to today, with the ones matching the report interval first
 */
export function getRangePresets(
  today: Date,
  weekStartsOn: 0 | 1 = 1,
  interval: ReportInterval = REPORT_INTERVALS.weekly,
): RangePreset[] {
  const lastWeek = subWeeks(today, 1);
  const lastMonth = subMonths(today, 1);
  const biweekly = interval === REPORT_INTERVALS.biweekly;
  const presets = {
    lastWeek: {
      label: 'Last week',
      from: toDateKey(startOfWeek(lastWeek, { weekStartsOn })),
      to: toDateKey(endOfWeek(lastWeek, { weekStartsOn })),
    },
    thisWeek: {
      label: 'This week',
      from: toDateKey(startOfWeek(today, { weekStartsOn })),
      to: toDateKey(endOfWeek(today, { weekStartsOn })),
    },
    last2Weeks: biweekly
      ? {
          label: 'Last 2-week period',
          ...shiftPeriod(getPeriod(today, { interval, weekStartsOn }), -1, interval),
        }
      : {
          label: 'Last 2 weeks',
          from: toDateKey(startOfWeek(subWeeks(today, 2), { weekStartsOn })),
          to: toDateKey(addDays(startOfWeek(today, { weekStartsOn }), -1)),
        },
    thisMonth: { label: 'This month', from: toDateKey(startOfMonth(today)), to: toDateKey(endOfMonth(today)) },
    lastMonth: { label: 'Last month', from: toDateKey(startOfMonth(lastMonth)), to: toDateKey(endOfMonth(lastMonth)) },
  };
  const { lastWeek: lw, thisWeek: tw, last2Weeks: l2w, thisMonth: tm, lastMonth: lm } = presets;
  if (biweekly) return [l2w, lw, tw, tm, lm];
  if (interval === REPORT_INTERVALS.monthly) return [lm, tm, lw, tw, l2w];
  return [lw, tw, l2w, tm, lm];
}

export type PeriodOptions = {
  interval: ReportInterval;
  weekStartsOn: 0 | 1;
};

/** Move a period start by a number of periods */
function addPeriods(start: Date, amount: number, interval: ReportInterval) {
  if (interval === REPORT_INTERVALS.monthly) return addMonths(start, amount);
  return addWeeks(start, amount * (interval === REPORT_INTERVALS.biweekly ? 2 : 1));
}

/** Create a period from its first day */
const toPeriod = (start: Date, interval: ReportInterval): Period => ({
  from: toDateKey(start),
  to: toDateKey(addDays(addPeriods(start, 1, interval), -1)),
});

/** First day of the period containing a date */
function getPeriodStart(date: Date, { interval, weekStartsOn }: PeriodOptions) {
  if (interval === REPORT_INTERVALS.monthly) return startOfMonth(date);
  const weekStart = startOfWeek(date, { weekStartsOn });
  if (interval === REPORT_INTERVALS.weekly) return weekStart;
  const weeksFromAnchor = differenceInCalendarWeeks(weekStart, fromDateKey(BIWEEKLY_ANCHOR), { weekStartsOn });
  return subWeeks(weekStart, ((weeksFromAnchor % 2) + 2) % 2);
}

/**
 * Get the (week, 2 weeks or month) period containing a date
 * @param date {Date | DateKey}
 * @param options {PeriodOptions}
 * @returns {Period}
 */
export const getPeriod = (date: Date | DateKey, options: PeriodOptions): Period =>
  toPeriod(getPeriodStart(typeof date === 'string' ? fromDateKey(date) : date, options), options.interval);

/** Shift a period by a number of periods, e.g. -1 for the previous period */
export const shiftPeriod = (period: Period, amount: number, interval: ReportInterval): Period =>
  toPeriod(addPeriods(fromDateKey(period.from), amount, interval), interval);

/** All periods that overlap a range of days */
export function getPeriodsInRange(from: DateKey, to: DateKey, options: PeriodOptions): Period[] {
  const periods = [getPeriod(from, options)];
  while (periods.at(-1)!.to < to) periods.push(shiftPeriod(periods.at(-1)!, 1, options.interval));
  return periods;
}

/**
 * The period to suggest for a new report: the oldest finished period that still has unreported entries,
 * otherwise the last finished period.
 * @param today {Date}
 * @param options {PeriodOptions} - Report interval & start of the week
 * @param oldestUnbilledDate {DateKey | null} - Date of the oldest entry that is not reported yet
 */
export function getDefaultReportPeriod(
  today: Date,
  options: PeriodOptions,
  oldestUnbilledDate?: DateKey | null,
): Period {
  const current = getPeriod(today, options);
  if (oldestUnbilledDate) {
    const oldestPeriod = getPeriod(oldestUnbilledDate, options);
    if (oldestPeriod.to < current.from) return oldestPeriod;
  }
  return shiftPeriod(current, -1, options.interval);
}
/* -------------------------------------------------------------------------- */
/*                                Calculations                                */
/* -------------------------------------------------------------------------- */

/**
 * Calculate what an entry earns, in cents
 * - hours: hours × hourly rate
 * - treatment: amount × cut %
 */
export function calcEntryEarnings(entry: CalcEntry): number {
  if (entry.type === ENTRY_TYPES.hours) return Math.round((entry.hours ?? 0) * (entry.hourlyRateCents ?? 0));
  return Math.round(((entry.amountCents ?? 0) * (entry.cutPercent ?? 0)) / 100);
}

/**
 * Calculate the totals of a list of entries
 */
export function calcTotals(entries: CalcEntry[]): Totals {
  const totals: Totals = {
    totalHours: 0,
    hoursPayCents: 0,
    treatmentCount: 0,
    treatmentGrossCents: 0,
    treatmentEarningsCents: 0,
    totalCents: 0,
  };

  for (const entry of entries) {
    const earnings = calcEntryEarnings(entry);
    if (entry.type === ENTRY_TYPES.hours) {
      totals.totalHours += entry.hours ?? 0;
      totals.hoursPayCents += earnings;
    } else {
      totals.treatmentCount++;
      totals.treatmentGrossCents += entry.amountCents ?? 0;
      totals.treatmentEarningsCents += earnings;
    }
  }

  totals.totalHours = Math.round(totals.totalHours * 100) / 100;
  totals.totalCents = totals.hoursPayCents + totals.treatmentEarningsCents;
  return totals;
}

/* -------------------------------------------------------------------------- */
/*                                   Sharing                                  */
/* -------------------------------------------------------------------------- */

/**
 * Normalize a phone number for wa.me links (digits only, international format).
 * Numbers starting with a single 0 are assumed to be Dutch.
 * @example normalizePhone('06 1234 5678') -> '31612345678'
 */
export function normalizePhone(phone: string): string {
  const digits = phone.replace(/[^\d+]/g, '');
  if (digits.startsWith('+')) return digits.slice(1).replace(/\D/g, '');
  if (digits.startsWith('00')) return digits.slice(2);
  if (digits.startsWith('0')) return `31${digits.slice(1)}`;
  return digits;
}

/**
 * Build a WhatsApp share URL with a prefilled message
 */
export function buildWhatsAppUrl(text: string, phone?: string) {
  const number = phone ? normalizePhone(phone) : '';
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}

type ReportTextOptions = {
  settings: Pick<SettingsData, 'displayName' | 'employerName'>;
  periodStart: DateKey;
  periodEnd: DateKey;
  entries: Pick<EntryData, 'date' | 'description' | keyof CalcEntry | keyof ShiftTimes>[];
  totals: Totals;
};

/**
 * Build a plain text report (with WhatsApp *bold* formatting) for an employer
 */
export function buildReportText({ settings, periodStart, periodEnd, entries, totals }: ReportTextOptions) {
  const sorted = entries.toSorted((a, b) => a.date.localeCompare(b.date));
  const hourEntries = sorted.filter(({ type }) => type === ENTRY_TYPES.hours);
  const treatmentEntries = sorted.filter(({ type }) => type === ENTRY_TYPES.treatment);

  const lines: string[] = [];
  lines.push(`*Work report${settings.displayName ? ` – ${settings.displayName}` : ''}*`);
  lines.push(`Period: ${formatPeriod(periodStart, periodEnd)}`);

  if (hourEntries.length) {
    lines.push('', '*Hours*');
    hourEntries.forEach((entry) =>
      lines.push(
        `${formatDateKey(entry.date)}: ${formatEntryHours(entry)} × ${formatCents(entry.hourlyRateCents ?? 0)} = ${formatCents(calcEntryEarnings(entry))}`,
      ),
    );
    lines.push(`Subtotal: ${formatHours(totals.totalHours)} = ${formatCents(totals.hoursPayCents)}`);
  }

  if (treatmentEntries.length) {
    lines.push('', '*Treatments*');
    treatmentEntries.forEach((entry) =>
      lines.push(
        `${formatDateKey(entry.date)}: ${entry.description || 'Treatment'} – ${formatCents(entry.amountCents ?? 0)} × ${entry.cutPercent}% = ${formatCents(calcEntryEarnings(entry))}`,
      ),
    );
    lines.push(
      `Subtotal: ${totals.treatmentCount} treatment${sOrNoS(totals.treatmentCount)}, ${formatCents(totals.treatmentGrossCents)} gross = ${formatCents(totals.treatmentEarningsCents)}`,
    );
  }

  lines.push('', `*Total: ${formatCents(totals.totalCents)}*`);
  return lines.join('\n');
}
