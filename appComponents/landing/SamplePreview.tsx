import { ArrowRightIcon, CalendarDaysIcon, ClockIcon, FileTextIcon, ScissorsIcon } from 'lucide-react';
import StatusBadge from '@/appComponents/common/StatusBadge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  calcEntryEarnings,
  calcTotals,
  formatCents,
  formatDateKey,
  formatHours,
  formatPeriod,
} from '@/lib/commonUtils';
import { ENTRY_TYPES } from '@/models/constants/entryTypes';

const hourlyRateCents = 2000;
const treatmentCutPercent = 30;
const sampleEntries = [
  { date: '2026-11-09', type: ENTRY_TYPES.hours, hours: 5, hourlyRateCents },
  { date: '2026-11-11', type: ENTRY_TYPES.treatment, amountCents: 8000, cutPercent: treatmentCutPercent },
  { date: '2026-11-13', type: ENTRY_TYPES.hours, hours: 4, hourlyRateCents },
];
const samplePeriod = formatPeriod('2026-11-09', '2026-11-15');
const totals = calcTotals(sampleEntries);

function PreviewTotal({ label }: { label: string }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl bg-primary/10 px-3 py-2.5 text-primary">
      <dt className="text-sm font-medium">{label}</dt>
      <dd className="text-xl font-semibold tabular-nums">{formatCents(totals.totalCents)}</dd>
    </div>
  );
}

export default function SamplePreview() {
  return (
    <div className="overflow-hidden rounded-3xl border bg-card shadow-xl shadow-primary/10">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 border-b px-4 py-3 sm:px-5">
        <h2 className="text-sm font-semibold">A week at the salon</h2>
        <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">Sample data</span>
      </div>
      <Tabs defaultValue="calendar" className="gap-4 p-4 sm:p-5">
        <TabsList aria-label="Sample screens" className="h-11 w-full">
          <TabsTrigger value="calendar">
            <CalendarDaysIcon aria-hidden="true" /> Calendar
          </TabsTrigger>
          <TabsTrigger value="report">
            <FileTextIcon aria-hidden="true" /> Draft report
          </TabsTrigger>
        </TabsList>

        <TabsContent value="calendar" className="rounded-lg focus-visible:ring-2 focus-visible:ring-ring">
          <div className="mb-3">
            <h3 className="font-semibold">Work log</h3>
            <p className="mt-0.5 text-xs text-muted-foreground">{samplePeriod}</p>
          </div>
          <ul className="mb-3 divide-y overflow-hidden rounded-xl border">
            {sampleEntries.map((entry) => {
              const isHours = entry.type === ENTRY_TYPES.hours;
              const Icon = isHours ? ClockIcon : ScissorsIcon;
              return (
                <li key={entry.date} className="flex items-center gap-2.5 px-2.5 py-2 sm:gap-3 sm:px-3">
                  <Icon className="size-4 shrink-0 text-primary" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{isHours ? 'Salon hours' : 'Grooming treatment'}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatDateKey(entry.date, 'EEE d MMM')} &middot;{' '}
                      {isHours ? formatHours(entry.hours) : `${entry.cutPercent}% of ${formatCents(entry.amountCents)}`}
                    </p>
                  </div>
                  <span className="shrink-0 font-medium tabular-nums">{formatCents(calcEntryEarnings(entry))}</span>
                </li>
              );
            })}
          </ul>
          <dl>
            <PreviewTotal label="Earned this week" />
          </dl>
          <p className="mt-3 text-xs text-muted-foreground">Open Draft report to see how these entries add up.</p>
        </TabsContent>

        <TabsContent value="report" className="rounded-lg focus-visible:ring-2 focus-visible:ring-ring">
          <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="font-semibold">Earnings report</h3>
              <p className="mt-0.5 text-xs text-muted-foreground">{samplePeriod}</p>
            </div>
            <StatusBadge status="draft" />
          </div>
          <dl className="mb-3 divide-y overflow-hidden rounded-xl border">
            <div className="flex items-center justify-between gap-2.5 px-2.5 py-2 sm:px-3">
              <dt>
                <span className="block font-medium">Hours pay</span>
                <span className="block text-xs text-muted-foreground">
                  {formatHours(totals.totalHours)} at {formatCents(hourlyRateCents)} per hour
                </span>
              </dt>
              <dd className="font-medium tabular-nums">{formatCents(totals.hoursPayCents)}</dd>
            </div>
            <div className="flex items-center justify-between gap-2.5 px-2.5 py-2 sm:px-3">
              <dt>
                <span className="block font-medium">Treatment commission</span>
                <span className="block text-xs text-muted-foreground">
                  {treatmentCutPercent}% of {formatCents(totals.treatmentGrossCents)} in treatments
                </span>
              </dt>
              <dd className="font-medium tabular-nums">{formatCents(totals.treatmentEarningsCents)}</dd>
            </div>
          </dl>
          <dl>
            <PreviewTotal label="Total earnings" />
          </dl>
          <ol aria-label="Report stages" className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
            <li className="flex items-center gap-1.5">
              Draft <ArrowRightIcon className="size-3" aria-hidden="true" />
            </li>
            <li className="flex items-center gap-1.5">
              Sent <ArrowRightIcon className="size-3" aria-hidden="true" />
            </li>
            <li>Paid</li>
          </ol>
        </TabsContent>
      </Tabs>
    </div>
  );
}
