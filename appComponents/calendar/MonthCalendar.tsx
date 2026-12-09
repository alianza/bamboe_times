'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ChevronLeftIcon, ChevronRightIcon, FilePlus2Icon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { PendingIcon, PendingLabel } from '@/appComponents/common/LinkPending';
import { StatusDot } from '@/appComponents/common/StatusBadge';
import { useToday } from '@/hooks/use-today';
import DayEditor from './DayEditor';
import {
  calcTotals,
  formatCents,
  formatDateKey,
  formatHours,
  formatPeriod,
  formatShortRange,
  getWeekNumber,
  shiftMonth,
  shiftPeriod,
  sOrNoS,
} from '@/lib/commonUtils';
import { REPORT_INTERVAL_PERIOD_NAMES, REPORT_INTERVALS } from '@/models/constants/reportIntervals';
import type { DateKey, EntryData, EntryStatus, Period, ReportInterval, SettingsData } from '@/lib/types';

const STATUS_ORDER: EntryStatus[] = ['unbilled', 'draft', 'sent', 'paid'];

const STATUS_LEGEND_LABELS: Record<EntryStatus, string> = {
  unbilled: 'Not reported',
  draft: 'In draft report',
  sent: 'Sent',
  paid: 'Paid',
};

const monthLinkClass = buttonVariants({ variant: 'outline', size: 'icon-sm' });

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-lg font-semibold tabular-nums">{value}</p>
      {sub && <p className="text-xs text-muted-foreground tabular-nums">{sub}</p>}
    </div>
  );
}

/** The least progressed status of a day, e.g. "unbilled" if any entry hasn't been reported yet */
const getDayStatus = (entries: EntryData[]) =>
  STATUS_ORDER[Math.min(...entries.map(({ status }) => STATUS_ORDER.indexOf(status)))];

const inPeriod = (date: DateKey | null, { from, to }: Period) => !!date && date >= from && date <= to;

/** E.g. "This week", "Last 2 weeks", "Next month" or just "Month" for other periods */
function getPeriodTitle(period: Period, today: DateKey | null, interval: ReportInterval) {
  const name = REPORT_INTERVAL_PERIOD_NAMES[interval];
  if (inPeriod(today, period)) return interval === REPORT_INTERVALS.biweekly ? `These ${name}` : `This ${name}`;
  if (inPeriod(today, shiftPeriod(period, 1, interval))) return `Last ${name}`;
  if (inPeriod(today, shiftPeriod(period, -1, interval))) return `Next ${name}`;
  return name[0].toUpperCase() + name.slice(1);
}

type MonthCalendarProps = {
  monthKey: string;
  weeks: DateKey[][];
  /** Report periods (week, 2 weeks or month) overlapping the visible days */
  periods: Period[];
  entries: EntryData[];
  settings: SettingsData;
};

function MonthCalendar({ monthKey, weeks, periods, entries, settings }: MonthCalendarProps) {
  const today = useToday();
  const [selectedDate, setSelectedDate] = useState<DateKey | null>(null);
  const interval = settings.reportInterval;
  const monthly = interval === REPORT_INTERVALS.monthly;
  const periodName = REPORT_INTERVAL_PERIOD_NAMES[interval];

  // The period shown in the summary; defaults to the current period, or the first period of other months
  const [pickedPeriodStart, setPickedPeriodStart] = useState<DateKey | null>(null);
  const period =
    periods.find(({ from }) => from === pickedPeriodStart) ??
    periods.find((period) => inPeriod(today, period)) ??
    periods.find(({ to }) => to >= `${monthKey}-01`) ??
    periods[0];
  const periodIndex = periods.indexOf(period);
  const previousPeriod = periods[periodIndex - 1];
  const nextPeriod = periods[periodIndex + 1];

  const entriesByDate = useMemo(() => Map.groupBy(entries, ({ date }) => date), [entries]);
  const monthTotals = calcTotals(entries.filter(({ date }) => date.startsWith(monthKey)));
  const periodEntries = entries.filter(({ date }) => inPeriod(date, period));
  const periodTotals = calcTotals(periodEntries);
  const unbilledCount = periodEntries.filter(({ status }) => status === 'unbilled').length;

  const selectDate = (date: DateKey) => {
    setSelectedDate(date);
    const selectedPeriod = periods.find((period) => inPeriod(date, period));
    if (selectedPeriod) setPickedPeriodStart(selectedPeriod.from);
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <h1 className="mr-auto text-xl font-semibold">{formatDateKey(`${monthKey}-01`, 'MMMM yyyy')}</h1>
        {today && !today.startsWith(monthKey) && (
          <Link
            prefetch
            href={`/calendar?month=${today.slice(0, 7)}`}
            className={buttonVariants({ variant: 'outline', size: 'sm' })}
          >
            <PendingLabel>Today</PendingLabel>
          </Link>
        )}
        <Link
          prefetch
          href={`/calendar?month=${shiftMonth(monthKey, -1)}`}
          className={monthLinkClass}
          aria-label="Previous month"
        >
          <PendingIcon>
            <ChevronLeftIcon />
          </PendingIcon>
        </Link>
        <Link prefetch href={`/calendar?month=${shiftMonth(monthKey, 1)}`} className={monthLinkClass} aria-label="Next month">
          <PendingIcon>
            <ChevronRightIcon />
          </PendingIcon>
        </Link>
      </div>

      {/* Mobile: the days of the month as a list, one card per week */}
      <div className="flex flex-col gap-2 sm:hidden">
        {weeks.map((week) => {
          const days = week.filter((date) => date.startsWith(monthKey));
          if (!days.length) return null;
          const weekEntries = week.flatMap((date) => entriesByDate.get(date) ?? []);
          const weekNumber = getWeekNumber(week[0], settings.weekStartsOn);
          return (
            <section key={week[0]} aria-label={`Week ${weekNumber}`}>
              <h2 className="flex items-baseline gap-2 px-1 pb-1 text-xs text-muted-foreground">
                <span className="font-semibold text-foreground">Week {weekNumber}</span>
                <span className="mr-auto">{formatShortRange(week[0], week[6])}</span>
                {weekEntries.length > 0 && (
                  <span className="tabular-nums">{formatCents(calcTotals(weekEntries).totalCents)}</span>
                )}
              </h2>
              <ul className="overflow-hidden rounded-xl border">
                {days.map((date) => {
                  const dayEntries = entriesByDate.get(date) ?? [];
                  const totals = dayEntries.length ? calcTotals(dayEntries) : null;
                  const details = totals && [
                    totals.totalHours > 0 && formatHours(totals.totalHours),
                    totals.treatmentCount > 0 && `${totals.treatmentCount} treatment${sOrNoS(totals.treatmentCount)}`,
                  ];

                  return (
                    <li key={date} className="not-last:border-b">
                      <button
                        type="button"
                        onClick={() => selectDate(date)}
                        className={cn(
                          'flex min-h-12 w-full items-center gap-3 px-3 py-2 text-left',
                          'transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:outline-none',
                          !monthly && inPeriod(date, period) && 'bg-primary/5',
                        )}
                        aria-label={`${formatDateKey(date, 'EEEE d MMMM')}${totals ? `, ${formatCents(totals.totalCents)}` : ''}`}
                      >
                        <span
                          className={cn(
                            'flex size-10 shrink-0 flex-col items-center justify-center rounded-lg leading-none',
                            date === today ? 'bg-primary text-primary-foreground' : 'text-muted-foreground',
                          )}
                        >
                          <span className="text-[0.65rem] uppercase">{formatDateKey(date, 'EEE')}</span>
                          <span className={cn('text-base font-semibold', date !== today && 'text-foreground')}>
                            {Number(date.slice(8))}
                          </span>
                        </span>
                        <span className="min-w-0 flex-1 truncate text-sm text-muted-foreground">
                          {details?.filter(Boolean).join(' · ')}
                        </span>
                        {totals && (
                          <span className="flex items-center gap-2">
                            <span className="font-semibold tabular-nums">{formatCents(totals.totalCents)}</span>
                            <StatusDot status={getDayStatus(dayEntries)} />
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>

      {/* Desktop: the month as a grid of weeks */}
      <div className="hidden overflow-hidden rounded-xl border sm:block">
        <div className="grid grid-cols-7 border-b bg-muted/50 text-center text-xs font-medium text-muted-foreground">
          {weeks[0].map((date) => (
            <div key={date} className="py-2">
              {formatDateKey(date, 'EEEEEE')}
            </div>
          ))}
        </div>
        {weeks.map((week) => (
          <div key={week[0]} className="grid grid-cols-7 not-last:border-b">
            {week.map((date) => {
              const dayEntries = entriesByDate.get(date) ?? [];
              const totals = dayEntries.length ? calcTotals(dayEntries) : null;
              const inMonth = date.startsWith(monthKey);

              return (
                <button
                  key={date}
                  type="button"
                  onClick={() => selectDate(date)}
                  className={cn(
                    'flex min-h-16 flex-col items-stretch gap-0.5 p-1 text-left not-last:border-r sm:min-h-24 sm:p-2',
                    'transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:outline-none',
                    !inMonth && 'bg-muted/30 text-muted-foreground',
                    !monthly && inPeriod(date, period) && 'bg-primary/5',
                  )}
                  aria-label={`${formatDateKey(date, 'EEEE d MMMM')}${totals ? `, ${formatCents(totals.totalCents)}` : ''}`}
                >
                  <span className="flex items-center justify-between">
                    <span
                      className={cn(
                        'flex size-6 items-center justify-center rounded-full text-xs sm:text-sm',
                        date === today && 'bg-primary font-semibold text-primary-foreground',
                      )}
                    >
                      {Number(date.slice(8))}
                    </span>
                    {dayEntries.length > 0 && <StatusDot status={getDayStatus(dayEntries)} />}
                  </span>
                  {totals && (
                    <>
                      <span className="truncate text-[0.65rem] font-semibold tabular-nums sm:text-xs">
                        {formatCents(totals.totalCents)}
                      </span>
                      {totals.totalHours > 0 && (
                        <span className="hidden truncate text-xs text-muted-foreground sm:block">
                          {formatHours(totals.totalHours)}
                        </span>
                      )}
                      {totals.treatmentCount > 0 && (
                        <span className="hidden truncate text-xs text-muted-foreground sm:block">
                          {totals.treatmentCount} ✂
                        </span>
                      )}
                    </>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        {STATUS_ORDER.map((status) => (
          <span key={status} className="flex items-center gap-1.5">
            <StatusDot status={status} />
            {STATUS_LEGEND_LABELS[status]}
          </span>
        ))}
      </div>

      <Card>
        <CardHeader className="flex items-center gap-2">
          <div className="mr-auto">
            <CardTitle>{getPeriodTitle(period, today, interval)}</CardTitle>
            <CardDescription>{formatPeriod(period.from, period.to)}</CardDescription>
          </div>
          {monthly ? (
            <>
              <Link
                prefetch
                href={`/calendar?month=${shiftMonth(monthKey, -1)}`}
                className={monthLinkClass}
                aria-label="Previous month"
              >
                <ChevronLeftIcon />
              </Link>
              <Link
                prefetch
                href={`/calendar?month=${shiftMonth(monthKey, 1)}`}
                className={monthLinkClass}
                aria-label="Next month"
              >
                <ChevronRightIcon />
              </Link>
            </>
          ) : (
            <>
              <Button
                variant="outline"
                size="icon-sm"
                aria-label={`Previous ${periodName}`}
                disabled={!previousPeriod}
                onClick={() => setPickedPeriodStart(previousPeriod?.from ?? null)}
              >
                <ChevronLeftIcon />
              </Button>
              <Button
                variant="outline"
                size="icon-sm"
                aria-label={`Next ${periodName}`}
                disabled={!nextPeriod}
                onClick={() => setPickedPeriodStart(nextPeriod?.from ?? null)}
              >
                <ChevronRightIcon />
              </Button>
            </>
          )}
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Stat
            label="Hours"
            value={formatHours(periodTotals.totalHours)}
            sub={formatCents(periodTotals.hoursPayCents)}
          />
          <Stat
            label="Treatments"
            value={String(periodTotals.treatmentCount)}
            sub={formatCents(periodTotals.treatmentEarningsCents)}
          />
          <Stat label="Total" value={formatCents(periodTotals.totalCents)} />
          <div className="flex flex-col justify-center gap-1">
            <p className="text-xs text-muted-foreground">
              {!periodEntries.length
                ? 'No entries'
                : unbilledCount
                  ? `${unbilledCount} not reported`
                  : 'Everything reported'}
            </p>
            {unbilledCount > 0 && (
              <Link
                href={`/reports/new?from=${period.from}&to=${period.to}`}
                className={buttonVariants({ size: 'sm' })}
              >
                <FilePlus2Icon /> Report {periodName}
              </Link>
            )}
          </div>
        </CardContent>
        {!monthly && (
          <CardFooter className="text-xs text-muted-foreground tabular-nums">
            {formatDateKey(`${monthKey}-01`, 'MMMM')}: {formatHours(monthTotals.totalHours)} ·{' '}
            {monthTotals.treatmentCount} treatment{sOrNoS(monthTotals.treatmentCount)} ·&nbsp;
            <span className="font-medium text-foreground">{formatCents(monthTotals.totalCents)}</span>
          </CardFooter>
        )}
      </Card>

      {selectedDate && (
        <DayEditor
          key={selectedDate}
          date={selectedDate}
          entries={entriesByDate.get(selectedDate) ?? []}
          settings={settings}
          onClose={() => setSelectedDate(null)}
        />
      )}
    </div>
  );
}

export default MonthCalendar;
