import { Suspense } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { format } from 'date-fns';
import { ArrowLeftIcon, LockIcon } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import StatusBadge from '@/appComponents/common/StatusBadge';
import EntriesTable from '@/appComponents/statements/EntriesTable';
import ShareButtons from '@/appComponents/statements/ShareButtons';
import StatusActions from '@/appComponents/statements/StatusActions';
import StatementNoteForm from '@/appComponents/statements/StatementNoteForm';
import SyncNotice from '@/appComponents/statements/SyncNotice';
import { getStatement } from '@/lib/data/statements';
import { countUnbilledEntries, getStatementEntries } from '@/lib/data/entries';
import { getSettings } from '@/lib/data/settings';
import { formatCents, formatPeriod } from '@/lib/commonUtils';
import { STATEMENT_STATUSES } from '@/models/constants/statementStatuses';
import { StatementSkeleton } from '@/appComponents/common/PageSkeletons';

export const metadata: Metadata = { title: 'Report' };

const formatTimestamp = (iso: string) => format(new Date(iso), 'd MMM yyyy');

async function StatementSection({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const statement = await getStatement(id);
  if (!statement) notFound();
  const isDraft = statement.status === STATEMENT_STATUSES.draft;
  const [entries, settings, unbilledCount] = await Promise.all([
    getStatementEntries(statement.id),
    getSettings(),
    isDraft ? countUnbilledEntries(statement.periodStart, statement.periodEnd) : 0,
  ]);

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle className="text-lg">{formatPeriod(statement.periodStart, statement.periodEnd)}</CardTitle>
            <StatusBadge status={statement.status} />
          </div>
          <CardDescription>
            {[
              `Created ${formatTimestamp(statement.createdAt)}`,
              statement.sentAt && `sent ${formatTimestamp(statement.sentAt)}`,
              statement.paidAt && `paid ${formatTimestamp(statement.paidAt)}`,
            ]
              .filter(Boolean)
              .join(' · ')}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <p className="text-3xl font-semibold tabular-nums">{formatCents(statement.totals.totalCents)}</p>
          {unbilledCount > 0 && <SyncNotice id={statement.id} count={unbilledCount} />}
          <div className="flex flex-col gap-2">
            <p className="text-sm font-medium">Send to {settings.employerName || 'your employer'}</p>
            <ShareButtons statement={statement} entries={entries} settings={settings} />
          </div>
          <StatusActions statement={statement} />
          {!isDraft && (
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <LockIcon className="size-3" /> The entries of this report are locked. Move it back to draft to edit them.
            </p>
          )}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Entries</CardTitle>
        </CardHeader>
        <CardContent>
          <EntriesTable entries={entries} totals={statement.totals} />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Note</CardTitle>
          <CardDescription>Added to the PDF</CardDescription>
        </CardHeader>
        <CardContent>
          <StatementNoteForm id={statement.id} note={statement.note} />
        </CardContent>
      </Card>
    </>
  );
}

export default function StatementPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <div className="flex flex-col gap-4">
      <Link href="/statements" className={buttonVariants({ variant: 'ghost', size: 'sm', className: 'self-start' })}>
        <ArrowLeftIcon /> All reports
      </Link>
      <Suspense fallback={<StatementSkeleton />}>
        <StatementSection params={params} />
      </Suspense>
    </div>
  );
}
