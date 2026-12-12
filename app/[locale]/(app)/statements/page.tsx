import { Suspense } from 'react';
import type { Metadata } from 'next';
import { useTranslations } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { ChevronRightIcon, FilePlus2Icon } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { PendingLabel } from '@/appComponents/common/LinkPending';
import StatusBadge from '@/appComponents/common/StatusBadge';
import { STATEMENT_STATUSES_ENUM } from '@/models/constants/statementStatuses';
import { countStatementsByStatus, getStatements, isStatementStatus } from '@/lib/data/statements';
import { getFormatters } from '@/lib/serverUtils';
import { getSettings } from '@/lib/data/settings';
import { StatementsSkeleton } from '@/appComponents/common/PageSkeletons';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Statements');
  return { title: t('metaTitle') };
}

type StatementsSearchParams = Promise<{ status?: string }>;

function SummaryCard({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <Card size="sm">
      <CardContent>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-lg font-semibold tabular-nums">{value}</p>
        <p className="text-xs text-muted-foreground">{sub}</p>
      </CardContent>
    </Card>
  );
}

async function StatementsSection({ searchParams }: { searchParams: StatementsSearchParams }) {
  const params = await searchParams;
  const status = isStatementStatus(params.status) ? params.status : undefined;
  const [statements, counts, settings] = await Promise.all([
    getStatements(status),
    countStatementsByStatus(),
    getSettings(),
  ]);
  const [t, tStatus, f] = await Promise.all([
    getTranslations('Statements.list'),
    getTranslations('Common.statementStatus'),
    getFormatters(),
  ]);
  const filters = [
    { label: t('all'), href: '/statements', active: !status },
    ...STATEMENT_STATUSES_ENUM.map((value) => ({
      label: t('filterWithCount', { label: tStatus(value), count: counts[value].count }),
      href: `/statements?status=${value}`,
      active: status === value,
    })),
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3">
        <SummaryCard
          label={t('awaitingPayment')}
          value={f.cents(counts.sent.totalCents)}
          sub={t('sentReports', { count: counts.sent.count })}
        />
        <SummaryCard
          label={t('notSentYet')}
          value={f.cents(counts.draft.totalCents)}
          sub={t('drafts', { count: counts.draft.count })}
        />
      </div>
      <nav className="flex gap-1 overflow-x-auto" aria-label={t('filterLabel')}>
        {filters.map(({ label, href, active }) => (
          <Link
            key={href}
            href={href}
            prefetch
            className={buttonVariants({ variant: active ? 'secondary' : 'ghost', size: 'sm' })}
            aria-current={active ? 'page' : undefined}
          >
            <PendingLabel>{label}</PendingLabel>
          </Link>
        ))}
      </nav>
      {statements.length ? (
        <ul className="flex flex-col gap-2">
          {statements.map((statement) => (
            <li key={statement.id}>
              <Link
                href={`/statements/${statement.id}`}
                className="flex items-center gap-3 rounded-xl border bg-card p-4 transition-colors hover:bg-muted"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium"> {f.period(statement.periodStart, statement.periodEnd)}</p>
                  <p className="text-xs text-muted-foreground">
                    {[
                      settings.employers.find(({ id }) => id === statement.employerId)?.name ??
                        (!statement.employerId ? settings.employers[0]?.name : null),
                      statement.totals.totalHours > 0 && f.hours(statement.totals.totalHours),
                      statement.totals.treatmentCount > 0 &&
                        t('treatments', { count: statement.totals.treatmentCount }),
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <span className="font-semibold tabular-nums">{f.cents(statement.totals.totalCents)}</span>
                  <StatusBadge status={statement.status} />
                </div>
                <ChevronRightIcon className="size-4 text-muted-foreground" />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="py-8 text-center text-sm text-muted-foreground">{t('empty')}</p>
      )}
    </div>
  );
}

export default function StatementsPage({ searchParams }: { searchParams: StatementsSearchParams }) {
  const t = useTranslations('Statements.list');
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">{t('title')}</h1>
        <Link href="/reports/new" className={buttonVariants({ size: 'sm' })}>
          <FilePlus2Icon /> {t('newReport')}
        </Link>
      </div>
      <Suspense fallback={<StatementsSkeleton />}>
        <StatementsSection searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
