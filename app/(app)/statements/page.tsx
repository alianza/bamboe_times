import { Suspense } from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { ChevronRightIcon, FilePlus2Icon } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { PendingLabel } from '@/appComponents/common/LinkPending';
import StatusBadge from '@/appComponents/common/StatusBadge';
import { STATEMENT_STATUS_LABELS, STATEMENT_STATUSES_ENUM } from '@/models/constants/statementStatuses';
import { countStatementsByStatus, getStatements, isStatementStatus } from '@/lib/data/statements';
import { formatCents, formatHours, formatPeriod, sOrNoS } from '@/lib/commonUtils';
import { StatementsSkeleton } from '@/appComponents/common/PageSkeletons';

export const metadata: Metadata = { title: 'Reports' };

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
  const [statements, counts] = await Promise.all([getStatements(status), countStatementsByStatus()]);
  const filters = [
    { label: 'All', href: '/statements', active: !status },
    ...STATEMENT_STATUSES_ENUM.map((value) => ({
      label: `${STATEMENT_STATUS_LABELS[value]} (${counts[value].count})`,
      href: `/statements?status=${value}`,
      active: status === value,
    })),
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3">
        <SummaryCard
          label="Awaiting payment"
          value={formatCents(counts.sent.totalCents)}
          sub={`${counts.sent.count} sent report${sOrNoS(counts.sent.count)}`}
        />
        <SummaryCard
          label="Not sent yet"
          value={formatCents(counts.draft.totalCents)}
          sub={`${counts.draft.count} draft${sOrNoS(counts.draft.count)}`}
        />
      </div>
      <nav className="flex gap-1 overflow-x-auto" aria-label="Filter by status">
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
                  <p className="truncate font-medium">{formatPeriod(statement.periodStart, statement.periodEnd)}</p>
                  <p className="text-xs text-muted-foreground">
                    {[
                      statement.totals.totalHours > 0 && formatHours(statement.totals.totalHours),
                      statement.totals.treatmentCount > 0 &&
                        `${statement.totals.treatmentCount} treatment${sOrNoS(statement.totals.treatmentCount)}`,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <span className="font-semibold tabular-nums">{formatCents(statement.totals.totalCents)}</span>
                  <StatusBadge status={statement.status} />
                </div>
                <ChevronRightIcon className="size-4 text-muted-foreground" />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="py-8 text-center text-sm text-muted-foreground">No reports yet.</p>
      )}
    </div>
  );
}

export default function StatementsPage({ searchParams }: { searchParams: StatementsSearchParams }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Reports</h1>
        <Link href="/reports/new" className={buttonVariants({ size: 'sm' })}>
          <FilePlus2Icon /> New report
        </Link>
      </div>
      <Suspense fallback={<StatementsSkeleton />}>
        <StatementsSection searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
