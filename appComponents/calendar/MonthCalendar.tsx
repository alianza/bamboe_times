'use client';

import { useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { ChevronLeftIcon, ChevronRightIcon, FilePlus2Icon } from 'lucide-react';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { PendingIcon, PendingLabel } from '@/appComponents/common/LinkPending';
import { StatusDot } from '@/appComponents/common/StatusBadge';
import { useToday } from '@/hooks/use-today';
import { CalendarDay, CalendarWeekdays } from './CalendarDay';
import DayEditor from './DayEditor';
import { calcTotals, getWeekNumber, shiftMonth, shiftPeriod } from '@/lib/commonUtils';
import { useFormatters } from '@/lib/formatters';
import { REPORT_INTERVALS } from '@/models/constants/reportIntervals';
import type { DateKey, EntryData, EntryStatus, Period, ReportInterval, SettingsData } from '@/lib/types';

const STATUS_ORDER: EntryStatus[] = ['unbilled', 'draft', 'sent', 'paid'];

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

/** Which title the period gets, e.g. "This week", "Last 2 weeks", "Next month" or just "Month" for other periods */
function getPeriodTitleKey(period: Period, today: DateKey | null, interval: ReportInterval) {
  if (inPeriod(today, period)) return 'current';
  if (inPeriod(today, shiftPeriod(period, 1, interval))) return 'last';
  if (inPeriod(today, shiftPeriod(period, -1, interval))) return 'next';
  return 'other';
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
  const t = useTranslations('Calendar.month');
  const f = useFormatters();
  const today = useToday();
  const [selectedDate, setSelectedDate] = useState<DateKey | null>(null);
  const interval = settings.reportInterval;
  const monthly = interval === REPORT_INTERVALS.monthly;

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
        <h1 className="mr-auto text-xl font-semibold">{f.dateKey(`${monthKey}-01`, 'MMMM yyyy')}</h1>
        {today && !today.startsWith(monthKey) && (
          <Link
            prefetch
            href={`/calendar?month=${today.slice(0, 7)}`}
            className={buttonVariants({ variant: 'outline', size: 'sm' })}
          >
            <PendingLabel>{t('today')}</PendingLabel>
          </Link>
        )}
        <Link
          prefetch
          href={`/calendar?month=${shiftMonth(monthKey, -1)}`}
          className={monthLinkClass}
          aria-label={t('previousMonth')}
        >
          <PendingIcon>
            <ChevronLeftIcon />
          </PendingIcon>
        </Link>
        <Link
          prefetch
          href={`/calendar?month=${shiftMonth(monthKey, 1)}`}
          className={monthLinkClass}
          aria-label={t('nextMonth')}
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
          const weekEntries = week.flatMap((date) => entriesByDate.get(date) ?? []);
          const weekNumber = getWeekNumber(week[0], settings.weekStartsOn);
          return (
            <section key={week[0]} aria-label={t('week', { number: weekNumber })}>
              <h2 className="flex items-baseline gap-2 px-1 pb-1 text-xs text-muted-foreground">
                <span className="font-semibold text-foreground">{t('week', { number: weekNumber })}</span>
                <span className="mr-auto">{f.shortRange(week[0], week[6])}</span>
                {weekEntries.length > 0 && (
                  <span className="tabular-nums">{f.cents(calcTotals(weekEntries).totalCents)}</span>
                )}
              </h2>
              <ul className="overflow-hidden rounded-xl border">
                {days.map((date) => {
                  const dayEntries = entriesByDate.get(date) ?? [];
                  return (
                    <li key={date} className="not-last:border-b">
                      <CalendarDay
                        date={date}
                        totals={dayEntries.length ? calcTotals(dayEntries) : null}
                        status={dayEntries.length ? getDayStatus(dayEntries) : undefined}
                        variant="row"
                        today={date === today}
                        inPeriod={!monthly && inPeriod(date, period)}
                        onSelect={selectDate}
                      />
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
        <CalendarWeekdays week={weeks[0]} />
        {weeks.map((week) => (
          <div key={week[0]} className="grid grid-cols-7 not-last:border-b">
            {week.map((date) => {
              const dayEntries = entriesByDate.get(date) ?? [];
              return (
                <CalendarDay
                  key={date}
                  date={date}
                  totals={dayEntries.length ? calcTotals(dayEntries) : null}
                  status={dayEntries.length ? getDayStatus(dayEntries) : undefined}
                  variant="cell"
                  today={date === today}
                  inMonth={date.startsWith(monthKey)}
                  inPeriod={!monthly && inPeriod(date, period)}
                  className="min-h-24 p-2"
                  onSelect={selectDate}
                />
              );
            })}
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        {STATUS_ORDER.map((status) => (
          <span key={status} className="flex items-center gap-1.5">
            <StatusDot status={status} />
            {t(`legend.${status}`)}
          </span>
        ))}
      </div>

      <Card>
        <CardHeader className="flex items-center gap-2">
          <div className="mr-auto">
            <CardTitle>{t(`periodTitle.${getPeriodTitleKey(period, today, interval)}`, { interval })}</CardTitle>
            <CardDescription>{f.period(period.from, period.to)}</CardDescription>
          </div>
          {monthly ? (
            <>
              <Link
                prefetch
                href={`/calendar?month=${shiftMonth(monthKey, -1)}`}
                className={monthLinkClass}
                aria-label={t('previousMonth')}
              >
                <ChevronLeftIcon />
              </Link>
              <Link
                prefetch
                href={`/calendar?month=${shiftMonth(monthKey, 1)}`}
                className={monthLinkClass}
                aria-label={t('nextMonth')}
              >
                <ChevronRightIcon />
              </Link>
            </>
          ) : (
            <>
              <Button
                variant="outline"
                size="icon-sm"
                aria-label={t('previousPeriod', { interval })}
                disabled={!previousPeriod}
                onClick={() => setPickedPeriodStart(previousPeriod?.from ?? null)}
              >
                <ChevronLeftIcon />
              </Button>
              <Button
                variant="outline"
                size="icon-sm"
                aria-label={t('nextPeriod', { interval })}
                disabled={!nextPeriod}
                onClick={() => setPickedPeriodStart(nextPeriod?.from ?? null)}
              >
                <ChevronRightIcon />
              </Button>
            </>
          )}
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Stat label={t('hours')} value={f.hours(periodTotals.totalHours)} sub={f.cents(periodTotals.hoursPayCents)} />
          <Stat
            label={t('treatments')}
            value={String(periodTotals.treatmentCount)}
            sub={f.cents(periodTotals.treatmentEarningsCents)}
          />
          <Stat label={t('total')} value={f.cents(periodTotals.totalCents)} />
          <div className="flex flex-col justify-center gap-1">
            <p className="text-xs text-muted-foreground">
              {!periodEntries.length
                ? t('noEntries')
                : unbilledCount
                  ? t('notReported', { count: unbilledCount })
                  : t('everythingReported')}
            </p>
            {unbilledCount > 0 && (
              <Link
                href={`/reports/new?from=${period.from}&to=${period.to}`}
                className={buttonVariants({ size: 'sm' })}
              >
                <FilePlus2Icon /> {t('reportPeriod', { interval })}
              </Link>
            )}
          </div>
        </CardContent>
        {!monthly && (
          <CardFooter className="text-xs text-muted-foreground tabular-nums">
            {t.rich('monthSummary', {
              month: f.dateKey(`${monthKey}-01`, 'MMMM'),
              hours: f.hours(monthTotals.totalHours),
              count: monthTotals.treatmentCount,
              total: f.cents(monthTotals.totalCents),
              b: (chunks) => <span className="font-medium text-foreground">{chunks}</span>,
            })}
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
