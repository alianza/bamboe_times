import { Suspense } from 'react';
import type { Metadata } from 'next';
import { io } from 'next/cache';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import RangePicker from '@/appComponents/statements/RangePicker';
import EntriesTable from '@/appComponents/statements/EntriesTable';
import CreateStatementForm from '@/appComponents/statements/CreateStatementForm';
import { getSettings } from '@/lib/data/settings';
import { getEntriesInRange, getOldestUnbilledDate } from '@/lib/data/entries';
import { calcTotals, formatPeriod, getDefaultReportPeriod, isDateKey } from '@/lib/commonUtils';
import { NewReportSkeleton } from '@/appComponents/common/PageSkeletons';

export const metadata: Metadata = { title: 'New report' };

type NewReportSearchParams = Promise<{ from?: string; to?: string }>;

async function NewReportSection({ searchParams }: { searchParams: NewReportSearchParams }) {
  const params = await searchParams;
  // The period from the URL, or the oldest finished period (week, 2 weeks or month) that hasn't been reported yet
  const custom = isDateKey(params.from) && isDateKey(params.to) ? [params.from, params.to].sort() : null;
  if (!custom) await io();
  const settings = await getSettings();
  const { reportInterval: interval, weekStartsOn } = settings;
  const { from, to } = custom
    ? { from: custom[0], to: custom[1] }
    : getDefaultReportPeriod(new Date(), { interval, weekStartsOn }, await getOldestUnbilledDate());
  const entries = await getEntriesInRange(from, to, { unbilledOnly: true });

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader>
          <CardTitle>New report</CardTitle>
          <CardDescription>
            Choose a period. Only logged entries that haven&apos;t been reported yet are added to the report.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <RangePicker key={`${from}-${to}`} from={from} to={to} weekStartsOn={weekStartsOn} interval={interval} />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Preview</CardTitle>
          <CardDescription>{formatPeriod(from, to)}</CardDescription>
        </CardHeader>
        <CardContent>
          {entries.length ? (
            <EntriesTable entries={entries} totals={calcTotals(entries)} />
          ) : (
            <p className="text-sm text-muted-foreground">There are no unreported entries in this period.</p>
          )}
        </CardContent>
        {entries.length > 0 && (
          <CardFooter>
            <CreateStatementForm from={from} to={to} />
          </CardFooter>
        )}
      </Card>
    </div>
  );
}

export default function NewReportPage({ searchParams }: { searchParams: NewReportSearchParams }) {
  return (
    <Suspense fallback={<NewReportSkeleton />}>
      <NewReportSection searchParams={searchParams} />
    </Suspense>
  );
}
