import { Suspense } from 'react';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { io } from 'next/cache';
import { format } from 'date-fns';
import { InfoIcon } from 'lucide-react';
import MonthCalendar from '@/appComponents/calendar/MonthCalendar';
import { getSettings } from '@/lib/data/settings';
import { getEntriesInRange } from '@/lib/data/entries';
import { REPORT_INTERVALS } from '@/models/constants/reportIntervals';
import { getMonthGrid, getPeriod, getPeriodsInRange, isMonthKey, MONTH_KEY_FORMAT } from '@/lib/commonUtils';
import { CalendarSkeleton } from '@/appComponents/common/PageSkeletons';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Calendar');
  return { title: t('metaTitle') };
}

type CalendarSearchParams = Promise<{ month?: string; employer?: string }>;

async function CalendarSection({ searchParams }: { searchParams: CalendarSearchParams }) {
  const { month, employer } = await searchParams;
  if (!isMonthKey(month)) await io();
  const monthKey = isMonthKey(month) ? month : format(new Date(), MONTH_KEY_FORMAT);
  const settings = await getSettings();
  const selectedEmployerId =
    employer === 'all' ? 'all' : settings.employers.some(({ id }) => id === employer) ? employer! : 'all';
  const { reportInterval: interval, weekStartsOn } = settings;
  const weeks = getMonthGrid(monthKey, weekStartsOn);

  const periods =
    interval === REPORT_INTERVALS.monthly
      ? [getPeriod(`${monthKey}-01`, { interval, weekStartsOn })]
      : getPeriodsInRange(weeks[0][0], weeks.at(-1)!.at(-1)!, { interval, weekStartsOn });

  const from = [weeks[0][0], periods[0].from].sort()[0];
  const to = [weeks.at(-1)!.at(-1)!, periods.at(-1)!.to].sort()[1];
  const entries = await getEntriesInRange(from, to, {
    employerId: selectedEmployerId === 'all' ? undefined : selectedEmployerId,
    unassignedEmployerId: settings.employers[0]?.id,
  });
  const t = await getTranslations('Calendar');

  return (
    <div className="flex flex-col gap-4">
      {!settings.hourlyRateCents && !settings.defaultCutPercent && (
        <Link
          href="/settings"
          className="flex items-center gap-2 rounded-lg border border-primary/30 bg-primary/10 p-3 text-sm"
        >
          <InfoIcon className="size-4 shrink-0 text-primary" />
          {t('setRatesHint')}
        </Link>
      )}
      <MonthCalendar
        key={monthKey}
        monthKey={monthKey}
        weeks={weeks}
        periods={periods}
        entries={entries}
        settings={settings}
        selectedEmployerId={selectedEmployerId}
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
