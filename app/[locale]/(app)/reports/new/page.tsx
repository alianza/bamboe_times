import { Suspense } from 'react';
import type { Metadata } from 'next';
import { io } from 'next/cache';
import { getTranslations } from 'next-intl/server';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import RangePicker from '@/appComponents/statements/RangePicker';
import EntriesTable from '@/appComponents/statements/EntriesTable';
import CreateStatementForm from '@/appComponents/statements/CreateStatementForm';
import EmployerPicker from '@/appComponents/statements/EmployerPicker';
import { getSettings } from '@/lib/data/settings';
import { getEntriesInRange, getOldestUnbilledDate } from '@/lib/data/entries';
import { calcTotals, getDefaultReportPeriod, isDateKey } from '@/lib/commonUtils';
import { getFormatters } from '@/lib/serverUtils';
import { NewReportSkeleton } from '@/appComponents/common/PageSkeletons';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Reports');
  return { title: t('metaTitle') };
}

type NewReportSearchParams = Promise<{ from?: string; to?: string; employer?: string }>;

async function NewReportSection({ searchParams }: { searchParams: NewReportSearchParams }) {
  const params = await searchParams;
  // The period from the URL, or the oldest finished period (week, 2 weeks or month) that hasn't been reported yet
  const custom = isDateKey(params.from) && isDateKey(params.to) ? [params.from, params.to].sort() : null;
  if (!custom) await io();
  const settings = await getSettings();
  const employerId = settings.employers.some(({ id }) => id === params.employer)
    ? params.employer!
    : (settings.employers[0]?.id ?? null);
  const { reportInterval: interval, weekStartsOn } = settings;
  const { from, to } = custom
    ? { from: custom[0], to: custom[1] }
    : getDefaultReportPeriod(
        new Date(),
        { interval, weekStartsOn },
        await getOldestUnbilledDate(employerId, settings.employers[0]?.id),
      );
  const entries = await getEntriesInRange(from, to, {
    unbilledOnly: true,
    employerId,
    unassignedEmployerId: settings.employers[0]?.id,
  });
  const t = await getTranslations('Reports');
  const f = await getFormatters();

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader>
          <CardTitle>{t('title')}</CardTitle>
          <CardDescription>{t('description')}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <EmployerPicker employers={settings.employers} employerId={employerId} from={from} to={to} />
          <RangePicker
            key={`${from}-${to}`}
            from={from}
            to={to}
            employerId={employerId}
            weekStartsOn={weekStartsOn}
            interval={interval}
          />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>{t('preview')}</CardTitle>
          <CardDescription>{f.period(from, to)}</CardDescription>
        </CardHeader>
        <CardContent>
          {entries.length ? (
            <EntriesTable entries={entries} totals={calcTotals(entries)} />
          ) : (
            <p className="text-sm text-muted-foreground">{t('empty')}</p>
          )}
        </CardContent>
        {entries.length > 0 && (
          <CardFooter>
            <CreateStatementForm from={from} to={to} employerId={employerId} />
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
