'use client';

import { useMemo, useState, useSyncExternalStore } from 'react';
import { useTranslations } from 'next-intl';
import { Link, useRouter } from '@/i18n/navigation';
import { ChevronLeftIcon, ChevronRightIcon, FilePlus2Icon } from 'lucide-react';
import { Button, buttonVariants } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Popover, PopoverContent, PopoverDescription, PopoverTitle, PopoverTrigger } from '@/components/ui/popover';
import { PendingIcon, PendingLabel } from '@/appComponents/common/LinkPending';
import { StatusDot } from '@/appComponents/common/StatusBadge';
import { useToday } from '@/hooks/use-today';
import { CalendarDay, CalendarWeekdays } from './CalendarDay';
import DayEditor from './DayEditor';
import { calcTotals, getWeekNumber, shiftMonth, shiftPeriod } from '@/lib/commonUtils';
import { useFormatters } from '@/lib/formatters';
import { saveLastEmployerPreference, useLastEmployerPreference } from '@/lib/employerPreference';
import { REPORT_INTERVALS } from '@/models/constants/reportIntervals';
import type { DateKey, EntryData, Period, ReportInterval, SettingsData } from '@/lib/types';

const LOGGED_STATUS_ORDER = ['unbilled', 'draft', 'sent', 'paid'] as const;
const STATUS_ORDER = ['planned', ...LOGGED_STATUS_ORDER] as const;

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
  selectedEmployerId: string;
};

function MonthCalendar({ monthKey, weeks, periods, entries, settings, selectedEmployerId }: MonthCalendarProps) {
  const t = useTranslations('Calendar.month');
  const f = useFormatters();
  const router = useRouter();
  const today = useToday();
  const todayMonth = today?.slice(0, 7);
  const { subscribe, getSnapshot, getServerSnapshot } = useLastEmployerPreference();
  const storedEmployerId = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const lastEmployerId = settings.employers.some(({ id }) => id === storedEmployerId)
    ? storedEmployerId!
    : (settings.employers[0]?.id ?? '');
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
  const monthTotals = calcTotals(entries.filter((entry) => isLogged(entry) && entry.date.startsWith(monthKey)));
  const periodEntries = entries.filter(({ date }) => inPeriod(date, period));
  const loggedPeriodEntries = periodEntries.filter(isLogged);
  const periodTotals = calcTotals(loggedPeriodEntries);
  const unbilledCount = loggedPeriodEntries.filter(({ status }) => status === 'unbilled').length;
  const periodDraftCount = periodEntries.length - loggedPeriodEntries.length;
  const selectDate = (date: DateKey) => {
    setSelectedDate(date);
    const selectedPeriod = periods.find((period) => inPeriod(date, period));
    if (selectedPeriod) setPickedPeriodStart(selectedPeriod.from);
  };
  const calendarHref = (month: string) => `/calendar?month=${month}&employer=${selectedEmployerId}`;
  const reportEmployerId = selectedEmployerId === 'all' ? lastEmployerId || undefined : selectedEmployerId;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <h1 className="mr-auto text-xl font-semibold">{f.dateKey(`${monthKey}-01`, 'MMMM yyyy')}</h1>
        {settings.employers.length > 0 && (
          <Select
            items={[
              { value: 'all', label: t('allEmployers') },
              ...settings.employers.map(({ id, name }) => ({ value: id, label: name })),
            ]}
            value={selectedEmployerId}
            onValueChange={(value) => {
              if (!value) return;
              if (value !== 'all') saveLastEmployerPreference(value);
              router.replace(`/calendar?month=${monthKey}&employer=${value}`, { scroll: false });
            }}
          >
            <SelectTrigger aria-label={t('employerFilter')} className="w-auto max-w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t('allEmployers')}</SelectItem>
              {settings.employers.map(({ id, name }) => (
                <SelectItem key={id} value={id}>
                  {name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
        {todayMonth && todayMonth !== monthKey && (
          <Link prefetch href={calendarHref(todayMonth)} className={buttonVariants({ variant: 'outline', size: 'sm' })}>
            <PendingLabel>{t('today')}</PendingLabel>
          </Link>
        )}
        <Link
          prefetch
          href={calendarHref(shiftMonth(monthKey, -1))}
          className={monthLinkClass}
          aria-label={t('previousMonth')}
        >
          <PendingIcon>
            <ChevronLeftIcon />
          </PendingIcon>
        </Link>
        <Link
          prefetch
          href={calendarHref(shiftMonth(monthKey, 1))}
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
          const weekEntries = week.flatMap((date) => entriesByDate.get(date) ?? []).filter(isLogged);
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

      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        {STATUS_ORDER.map((status) => {
          const label = t(`legend.${status}`);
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
                <PopoverDescription>{t(`legendDescription.${status}`)}</PopoverDescription>
              </PopoverContent>
            </Popover>
          );
        })}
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
                href={calendarHref(shiftMonth(monthKey, -1))}
                className={monthLinkClass}
                aria-label={t('previousMonth')}
              >
                <ChevronLeftIcon />
              </Link>
              <Link
                prefetch
                href={calendarHref(shiftMonth(monthKey, 1))}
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
                : !loggedPeriodEntries.length
                  ? t('noLoggedEntries')
                  : unbilledCount
                    ? t('notReported', { count: unbilledCount })
                    : t('everythingReported')}
            </p>
            {periodDraftCount > 0 && (
              <p className="text-xs text-muted-foreground">{t('draftCount', { count: periodDraftCount })}</p>
            )}
            {unbilledCount > 0 && (
              <Link
                href={`/reports/new?from=${period.from}&to=${period.to}${reportEmployerId ? `&employer=${reportEmployerId}` : ''}`}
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
          today={today}
          entries={entriesByDate.get(selectedDate) ?? []}
          settings={settings}
          defaultEmployerId={selectedEmployerId === 'all' ? lastEmployerId || null : selectedEmployerId}
          onEmployerSaved={saveLastEmployerPreference}
          onClose={() => setSelectedDate(null)}
        />
      )}
    </div>
  );
}

export default MonthCalendar;
