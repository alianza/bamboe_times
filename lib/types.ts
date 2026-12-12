import type { ENTRY_TYPES } from '@/models/constants/entryTypes';
import type { STATEMENT_STATUSES } from '@/models/constants/statementStatuses';
import type { REPORT_INTERVALS } from '@/models/constants/reportIntervals';
import type { ThemeColor } from '@/models/constants/themeColors';

export type EntryType = (typeof ENTRY_TYPES)[keyof typeof ENTRY_TYPES];
export type StatementStatus = (typeof STATEMENT_STATUSES)[keyof typeof STATEMENT_STATUSES];
export type EntryStatus = 'planned' | 'unbilled' | StatementStatus;
export type ReportInterval = (typeof REPORT_INTERVALS)[keyof typeof REPORT_INTERVALS];

/** Date in YYYY-MM-DD format */
export type DateKey = string;

export interface EmployerData {
  id: string;
  name: string;
  phone: string;
}

export interface SettingsData {
  displayName: string;
  hourlyRateCents: number;
  defaultCutPercent: number;
  employers: EmployerData[];
  weekStartsOn: 0 | 1;
  /** How often reports are sent / payment is asked for */
  reportInterval: ReportInterval;
  themeColor: ThemeColor;
}

/** An inclusive period of days */
export type Period = { from: DateKey; to: DateKey };

export interface CalcEntry {
  type: EntryType;
  hours?: number | null;
  hourlyRateCents?: number | null;
  amountCents?: number | null;
  cutPercent?: number | null;
}

/** Optional start & end time (HH:mm) of an hours entry; an end before the start means the next day */
export interface ShiftTimes {
  startTime?: string | null;
  endTime?: string | null;
  breakMinutes?: number | null;
}

export interface EntryData extends CalcEntry, ShiftTimes {
  id: string;
  employerId: string | null;
  date: DateKey;
  description?: string | null;
  note?: string | null;
  statementId: string | null;
  status: EntryStatus;
}

export interface Totals {
  totalHours: number;
  hoursPayCents: number;
  treatmentCount: number;
  treatmentGrossCents: number;
  treatmentEarningsCents: number;
  totalCents: number;
}

export interface StatementData {
  id: string;
  employerId: string | null;
  periodStart: DateKey;
  periodEnd: DateKey;
  totals: Totals;
  status: StatementStatus;
  sentAt: string | null;
  paidAt: string | null;
  note: string | null;
  createdAt: string;
}

export type ActionResult<T = undefined> =
  | { success: true; data?: T; message?: string }
  | { success: false; error: string; data?: undefined; message?: undefined };

export type ActionState<T = undefined> = ActionResult<T> | null;
