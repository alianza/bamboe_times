'use client';

import { useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { eachDayOfInterval } from 'date-fns';
import { ArrowRightIcon, CalendarDaysIcon, CheckCheckIcon, FileTextIcon, RotateCcwIcon, SendIcon } from 'lucide-react';
import { CalendarDay } from '@/appComponents/calendar/CalendarDay';
import { celebratePaid } from '@/appComponents/common/celebratePaid';
import StatusBadge from '@/appComponents/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { calcTotals, fromDateKey, getWeekNumber, toDateKey } from '@/lib/commonUtils';
import { useFormatters } from '@/lib/formatters';
import type { DateKey, StatementStatus } from '@/lib/types';
import { ENTRY_TYPES } from '@/models/constants/entryTypes';
import { STATEMENT_STATUSES } from '@/models/constants/statementStatuses';

const hourlyRateCents = 2000;
const treatmentCutPercent = 30;
const month = '2026-11';
const period = { from: '2026-11-09', to: '2026-11-15' };
const sampleEntries = [
  { date: '2026-11-09', type: ENTRY_TYPES.hours, hours: 5, hourlyRateCents },
  { date: '2026-11-11', type: ENTRY_TYPES.treatment, amountCents: 8000, cutPercent: treatmentCutPercent },
  { date: '2026-11-13', type: ENTRY_TYPES.hours, hours: 4, hourlyRateCents },
];
const draftShifts = new Map<DateKey, { startTime: string; endTime: string | null }>([
  ['2026-11-12', { startTime: '09:00', endTime: null }],
  ['2026-11-14', { startTime: '10:00', endTime: '14:00' }],
]);
const sampleWeek = eachDayOfInterval({ start: fromDateKey(period.from), end: fromDateKey(period.to) }).map(toDateKey);
const totals = calcTotals(sampleEntries);
const totalsByDay = new Map(
  Array.from(new Set(sampleEntries.map(({ date }) => date)), (date) => [
    date,
    calcTotals(sampleEntries.filter((entry) => entry.date === date)),
  ]),
);
const stages = [STATEMENT_STATUSES.draft, STATEMENT_STATUSES.sent, STATEMENT_STATUSES.paid];
const reportActions = {
  draft: { next: STATEMENT_STATUSES.sent, labelKey: 'markSent', Icon: SendIcon },
  sent: { next: STATEMENT_STATUSES.paid, labelKey: 'markPaid', Icon: CheckCheckIcon },
  paid: { next: STATEMENT_STATUSES.draft, labelKey: 'resetReport', Icon: RotateCcwIcon },
} as const;

function PreviewTotal({ label }: { label: string }) {
  const f = useFormatters();

  return (
    <div className="flex items-center justify-between gap-3 rounded-xl bg-primary/10 px-3 py-2.5 text-primary">
      <dt className="text-sm font-medium">{label}</dt>
      <dd className="text-xl font-semibold tabular-nums">{f.cents(totals.totalCents)}</dd>
    </div>
  );
}

export default function SamplePreview() {
  const t = useTranslations('Landing.sample');
  const tCommon = useTranslations('Common');
  const f = useFormatters();
  const [tab, setTab] = useState('calendar');
  const [status, setStatus] = useState<StatementStatus>(STATEMENT_STATUSES.draft);
  const [selectedDate, setSelectedDate] = useState<DateKey>(period.from);
  const reportTab = useRef<HTMLButtonElement>(null);
  const dayTotals = totalsByDay.get(selectedDate);
  const dayDraft = draftShifts.get(selectedDate);
  const draftDetails = dayDraft
    ? dayDraft.endTime
      ? t('plannedShift', { start: dayDraft.startTime, end: dayDraft.endTime })
      : t('startsAtUnknown', { time: dayDraft.startTime })
    : null;
  const dayStatus = dayDraft ? 'planned' : dayTotals ? status : null;
  const { next, labelKey, Icon } = reportActions[status];
  const samplePeriod = f.period(period.from, period.to);

  const advanceReport = () => {
    setStatus(next);
    if (next === STATEMENT_STATUSES.paid) celebratePaid();
  };

  return (
    <div className="overflow-hidden rounded-3xl border bg-card shadow-xl shadow-primary/10">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 border-b px-4 py-3 sm:px-5">
        <h2 className="text-sm font-semibold">{t('title')}</h2>
        <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">{t('badge')}</span>
      </div>
      <Tabs value={tab} onValueChange={setTab} className="gap-4 p-4 sm:p-5">
        <TabsList aria-label={t('tabsLabel')} className="h-11 w-full">
          <TabsTrigger value="calendar">
            <CalendarDaysIcon aria-hidden="true" /> {t('calendarTab')}
          </TabsTrigger>
          <TabsTrigger value="report" ref={reportTab}>
            <FileTextIcon aria-hidden="true" /> {t('reportTab')}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="calendar" className="rounded-lg focus-visible:ring-2 focus-visible:ring-ring">
          <h3 className="mb-2 text-lg font-semibold">{f.dateKey(`${month}-01`, 'MMMM yyyy')}</h3>
          <p className="flex items-baseline gap-2 px-1 pb-1 text-xs text-muted-foreground">
            <span className="font-semibold text-foreground">
              {t('week', { number: getWeekNumber(period.from, 1) })}
            </span>
            {f.shortRange(period.from, period.to)}
          </p>
          <ul className="overflow-hidden rounded-xl border">
            {sampleWeek.map((date) => (
              <li
                key={date}
                // Round the selected ring of the outer rows to the list's inner corners
                className="not-last:border-b first:*:rounded-t-[calc(var(--radius-xl)-1px)] last:*:rounded-b-[calc(var(--radius-xl)-1px)]"
              >
                <CalendarDay
                  date={date}
                  totals={totalsByDay.get(date) ?? null}
                  status={totalsByDay.has(date) ? status : undefined}
                  draftCount={draftShifts.has(date) ? 1 : 0}
                  variant="row"
                  inPeriod
                  selected={date === selectedDate}
                  onSelect={setSelectedDate}
                  className="min-h-11 py-0.5"
                />
              </li>
            ))}
          </ul>
          <div
            aria-live="polite"
            className="mt-2 flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-xs text-muted-foreground"
          >
            <p>
              <span className="font-medium text-foreground">{f.dateKey(selectedDate, 'EEE d MMM')}</span>
              {' · '}
              {!dayTotals
                ? draftDetails ?? t('noEntries')
                : dayTotals.totalHours
                  ? t('hoursAtRate', { hours: f.hours(dayTotals.totalHours), rate: f.cents(hourlyRateCents) })
                  : t('treatmentCut', {
                      percent: treatmentCutPercent,
                      gross: f.cents(dayTotals.treatmentGrossCents),
                    })}
            </p>
            {dayStatus && <StatusBadge status={dayStatus} />}
          </div>
          <div className="mt-3 rounded-xl border px-3 py-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="font-semibold">{t('sampleWeek')}</h4>
                <p className="text-xs text-muted-foreground">{samplePeriod}</p>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setTab('report');
                  reportTab.current?.focus();
                }}
              >
                {t('viewReport')} <ArrowRightIcon aria-hidden="true" />
              </Button>
            </div>
            <dl className="mt-2 grid grid-cols-3 gap-2 tabular-nums">
              <div>
                <dt className="text-xs text-muted-foreground">{t('hours')}</dt>
                <dd className="font-semibold">{f.hours(totals.totalHours)}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">{t('treatments')}</dt>
                <dd className="font-semibold">{totals.treatmentCount}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">{t('total')}</dt>
                <dd className="font-semibold">{f.cents(totals.totalCents)}</dd>
              </div>
            </dl>
            <p className="mt-2 text-xs text-muted-foreground">
              {t('draftEntriesExcluded', { count: draftShifts.size })}
            </p>
          </div>
        </TabsContent>

        <TabsContent value="report" className="rounded-lg focus-visible:ring-2 focus-visible:ring-ring">
          <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="font-semibold">{t('earningsReport')}</h3>
              <p className="mt-0.5 text-xs text-muted-foreground">{samplePeriod}</p>
            </div>
            <div aria-live="polite" aria-atomic="true">
              <span className="sr-only">{t('reportStatus')} </span>
              <StatusBadge status={status} />
            </div>
          </div>
          <dl className="mb-3 divide-y overflow-hidden rounded-xl border">
            <div className="flex items-center justify-between gap-2.5 px-2.5 py-2 sm:px-3">
              <dt>
                <span className="block font-medium">{t('hoursPay')}</span>
                <span className="block text-xs text-muted-foreground">
                  {t('hoursPayDetail', { hours: f.hours(totals.totalHours), rate: f.cents(hourlyRateCents) })}
                </span>
              </dt>
              <dd className="font-medium tabular-nums">{f.cents(totals.hoursPayCents)}</dd>
            </div>
            <div className="flex items-center justify-between gap-2.5 px-2.5 py-2 sm:px-3">
              <dt>
                <span className="block font-medium">{t('treatmentCommission')}</span>
                <span className="block text-xs text-muted-foreground">
                  {t('treatmentCommissionDetail', {
                    percent: treatmentCutPercent,
                    gross: f.cents(totals.treatmentGrossCents),
                  })}
                </span>
              </dt>
              <dd className="font-medium tabular-nums">{f.cents(totals.treatmentEarningsCents)}</dd>
            </div>
          </dl>
          <dl>
            <PreviewTotal label={t('totalEarnings')} />
          </dl>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <ol aria-label={t('stagesLabel')} className="flex items-center gap-1.5 text-xs text-muted-foreground">
              {stages.map((stage) => (
                <li
                  key={stage}
                  aria-current={stage === status ? 'step' : undefined}
                  className="flex items-center gap-1.5"
                >
                  <span className={stage === status ? 'font-semibold text-foreground' : undefined}>
                    {tCommon(`statementStatus.${stage}`)}
                  </span>
                  {stage !== STATEMENT_STATUSES.paid && <ArrowRightIcon className="size-3" aria-hidden="true" />}
                </li>
              ))}
            </ol>
            <Button
              variant={status === STATEMENT_STATUSES.paid ? 'outline' : 'default'}
              onClick={advanceReport}
              className="h-10"
            >
              <Icon aria-hidden="true" /> {t(labelKey)}
            </Button>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
