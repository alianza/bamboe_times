'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ChevronLeftIcon, ChevronRightIcon, FilePlus2Icon } from 'lucide-react';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Popover, PopoverContent, PopoverDescription, PopoverTitle, PopoverTrigger } from '@/components/ui/popover';
import { PendingIcon, PendingLabel } from '@/appComponents/common/LinkPending';
import { StatusDot } from '@/appComponents/common/StatusBadge';
import { useToday } from '@/hooks/use-today';
import { CalendarDay, CalendarWeekdays } from './CalendarDay';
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

const LOGGED_STATUS_ORDER = ['unbilled', 'draft', 'sent', 'paid'] as const;

const STATUS_LEGEND: Record<EntryStatus, { label: string; description: string }> = {
  planned: {
    label: 'Draft entry',
    description: 'Planned work. It stays out of totals and reports until you mark it as worked.',
  },
  unbilled: {
    label: 'Not reported',
    description: 'Logged work that counts toward totals but has not been added to a report yet.',
  },
  draft: {
    label: 'In draft report',
    description: 'This entry is in a report that has not been marked as sent. You can still edit the entry.',
  },
  sent: {
    label: 'Sent',
    description: 'The report is marked as sent and is awaiting payment. Its entries are locked.',
  },
  paid: {
    label: 'Paid',
    description: 'The report is marked as paid. Its entries are locked.',
  },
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

const isLogged = (entry: EntryData) => entry.status !== 'planned';

function getDaySummary(entries: EntryData[]) {
  const logged = entries.filter(isLogged);
  return {
    totals: logged.length ? calcTotals(logged) : null,
    status: LOGGED_STATUS_ORDER.find((status) => logged.some((entry) => entry.status === status)),
    draftCount: entries.length - logged.length,
  };
}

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
  const monthTotals = calcTotals(entries.filter((entry) => isLogged(entry) && entry.date.startsWith(monthKey)));
  const periodEntries = entries.filter(({ date }) => inPeriod(date, period));
  const loggedPeriodEntries = periodEntries.filter(isLogged);
  const periodTotals = calcTotals(loggedPeriodEntries);
  const unbilledCount = loggedPeriodEntries.filter(({ status }) => status === 'unbilled').length;
  const periodDraftCount = periodEntries.length - loggedPeriodEntries.length;
  const noEntriesLabel = periodDraftCount ? 'No logged entries' : 'No entries';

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
        <Link
          prefetch
          href={`/calendar?month=${shiftMonth(monthKey, 1)}`}
          className={monthLinkClass}
          aria-label="Next month"
        >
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
          const weekEntries = week.flatMap((date) => entriesByDate.get(date) ?? []).filter(isLogged);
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
                {days.map((date) => (
                  <li key={date} className="not-last:border-b">
                    <CalendarDay
                      date={date}
                      {...getDaySummary(entriesByDate.get(date) ?? [])}
                      variant="row"
                      today={date === today}
                      inPeriod={!monthly && inPeriod(date, period)}
                      onSelect={selectDate}
                    />
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>

      {/* Desktop: the month as a grid of weeks */}
      <div className="hidden overflow-hidden rounded-xl border sm:block">
        <CalendarWeekdays week={weeks[0]} />
        {weeks.map((week) => (
          <div key={week[0]} className="grid grid-cols-7 not-last:border-b">
            {week.map((date) => (
              <CalendarDay
                key={date}
                date={date}
                {...getDaySummary(entriesByDate.get(date) ?? [])}
                variant="cell"
                today={date === today}
                inMonth={date.startsWith(monthKey)}
                inPeriod={!monthly && inPeriod(date, period)}
                className="min-h-24 p-2"
                onSelect={selectDate}
              />
            ))}
          </div>
        ))}
      </div>

      <div role="group" aria-label="Calendar status legend" className="flex flex-wrap gap-x-3 gap-y-1">
        {(['planned', ...LOGGED_STATUS_ORDER] as const).map((status) => {
          const { label, description } = STATUS_LEGEND[status];
          return (
            <Popover key={status}>
              <PopoverTrigger
                openOnHover
                aria-label={label}
                className="inline-flex min-h-8 cursor-help items-center gap-1.5 rounded-sm px-1 text-xs text-muted-foreground underline decoration-dotted underline-offset-2 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
              >
                <StatusDot status={status} />
                {label}
              </PopoverTrigger>
              <PopoverContent side="top" initialFocus={false} className="w-56 gap-1 text-xs">
                <PopoverTitle>{label}</PopoverTitle>
                <PopoverDescription>{description}</PopoverDescription>
              </PopoverContent>
            </Popover>
          );
        })}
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
              {!loggedPeriodEntries.length
                ? noEntriesLabel
                : unbilledCount
                  ? `${unbilledCount} not reported`
                  : 'Everything reported'}
            </p>
            {periodDraftCount > 0 && (
              <p className="text-xs text-muted-foreground">
                {periodDraftCount} draft entr{periodDraftCount === 1 ? 'y' : 'ies'}
              </p>
            )}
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
            <p>
              {formatDateKey(`${monthKey}-01`, 'MMMM')}: {formatHours(monthTotals.totalHours)} ·{' '}
              {monthTotals.treatmentCount} treatment{sOrNoS(monthTotals.treatmentCount)} ·{' '}
              <span className="font-medium text-foreground">{formatCents(monthTotals.totalCents)}</span>
            </p>
          </CardFooter>
        )}
      </Card>

      {selectedDate && (
        <DayEditor
          key={selectedDate}
          date={selectedDate}
          today={today}
          entries={entriesByDate.get(selectedDate) ?? []}
          settings={settings}
          onClose={() => setSelectedDate(null)}
        />
      )}
    </div>
  );
}

export default MonthCalendar;
