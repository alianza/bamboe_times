import { Suspense } from 'react';
import Link from 'next/link';
import { io } from 'next/cache';
import { format } from 'date-fns';
import { InfoIcon } from 'lucide-react';
import MonthCalendar from '@/appComponents/calendar/MonthCalendar';
import { getSettings } from '@/lib/data/settings';
import { getEntriesInRange, getOldestUnbilledDate } from '@/lib/data/entries';
import { REPORT_INTERVALS } from '@/models/constants/reportIntervals';
import {
  getDefaultReportPeriod,
  getMonthGrid,
  getPeriod,
  getPeriodsInRange,
  isMonthKey,
  MONTH_KEY_FORMAT,
} from '@/lib/commonUtils';
import { CalendarSkeleton } from '@/appComponents/common/PageSkeletons';

type CalendarSearchParams = Promise<{ month?: string }>;

async function CalendarSection({ searchParams }: { searchParams: CalendarSearchParams }) {
  const { month } = await searchParams;
  if (!isMonthKey(month)) await io();
  const monthKey = isMonthKey(month) ? month : format(new Date(), MONTH_KEY_FORMAT);
  const settings = await getSettings();
  const { reportInterval: interval, weekStartsOn } = settings;
  const weeks = getMonthGrid(monthKey, weekStartsOn);

  // Report periods to summarize. Bi-weekly periods line up with the next report to send.
  const monthly = interval === REPORT_INTERVALS.monthly;
  const anchor =
    interval === REPORT_INTERVALS.biweekly
      ? getDefaultReportPeriod(new Date(), { interval, weekStartsOn }, await getOldestUnbilledDate()).from
      : null;
  const periods = monthly
    ? [getPeriod(`${monthKey}-01`, { interval, weekStartsOn })]
    : getPeriodsInRange(weeks[0][0], weeks.at(-1)!.at(-1)!, { interval, weekStartsOn, anchor });

  const from = [weeks[0][0], periods[0].from].sort()[0];
  const to = [weeks.at(-1)!.at(-1)!, periods.at(-1)!.to].sort()[1];
  const entries = await getEntriesInRange(from, to);

  return (
    <div className="flex flex-col gap-4">
      {!settings.hourlyRateCents && !settings.defaultCutPercent && (
        <Link
          href="/settings"
          className="flex items-center gap-2 rounded-lg border border-primary/30 bg-primary/10 p-3 text-sm"
        >
          <InfoIcon className="size-4 shrink-0 text-primary" />
          Set your hourly rate and cut in the settings first, so they&apos;re filled in automatically.
        </Link>
      )}
      <MonthCalendar
        key={monthKey}
        monthKey={monthKey}
        weeks={weeks}
        periods={periods}
        entries={entries}
        settings={settings}
      />
    </div>
  );
}

export default function CalendarPage({ searchParams }: { searchParams: CalendarSearchParams }) {
  return (
    <Suspense fallback={<CalendarSkeleton />}>
      <CalendarSection searchParams={searchParams} />
    </Suspense>
  );
}
