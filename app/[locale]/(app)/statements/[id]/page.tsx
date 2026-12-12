import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { useTranslations } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { ArrowLeftIcon, LockIcon } from 'lucide-react';
import { Link } from '@/i18n/navigation';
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
import { getFormatters } from '@/lib/serverUtils';
import { STATEMENT_STATUSES } from '@/models/constants/statementStatuses';
import { StatementSkeleton } from '@/appComponents/common/PageSkeletons';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Statements');
  return { title: t('detailMetaTitle') };
}

async function StatementSection({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const statement = await getStatement(id);
  if (!statement) notFound();
  const isDraft = statement.status === STATEMENT_STATUSES.draft;
  const [entries, settings, t, f] = await Promise.all([
    getStatementEntries(statement.id),
    getSettings(),
    getTranslations('Statements.detail'),
    getFormatters(),
  ]);
  const unbilledCount = isDraft
    ? await countUnbilledEntries(
        statement.periodStart,
        statement.periodEnd,
        statement.employerId,
        settings.employers[0]?.id,
      )
    : 0;
  const employer =
    settings.employers.find(({ id }) => id === statement.employerId) ??
    (statement.employerId ? undefined : settings.employers[0]);
  const formatTimestamp = (iso: string) => f.date(new Date(iso), 'd MMM yyyy');

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle className="text-lg">{f.period(statement.periodStart, statement.periodEnd)}</CardTitle>
            <StatusBadge status={statement.status} />
          </div>
          <CardDescription>
            {[
              t('created', { date: formatTimestamp(statement.createdAt) }),
              statement.sentAt && t('sent', { date: formatTimestamp(statement.sentAt) }),
              statement.paidAt && t('paid', { date: formatTimestamp(statement.paidAt) }),
            ]
              .filter(Boolean)
              .join(' · ')}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <p className="text-3xl font-semibold tabular-nums">{f.cents(statement.totals.totalCents)}</p>
          {unbilledCount > 0 && <SyncNotice id={statement.id} count={unbilledCount} />}
          <div className="flex flex-col gap-2">
            <p className="text-sm font-medium">{t('sendTo', { name: employer?.name || t('yourEmployer') })}</p>
            <ShareButtons statement={statement} entries={entries} settings={settings} employer={employer ?? null} />
          </div>
          <StatusActions statement={statement} />
          {!isDraft && (
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <LockIcon className="size-3" /> {t('locked')}
            </p>
          )}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>{t('entries')}</CardTitle>
        </CardHeader>
        <CardContent>
          <EntriesTable entries={entries} totals={statement.totals} />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>{t('note')}</CardTitle>
          <CardDescription>{t('noteDescription')}</CardDescription>
        </CardHeader>
        <CardContent>
          <StatementNoteForm id={statement.id} note={statement.note} />
        </CardContent>
      </Card>
    </>
  );
}

export default function StatementPage({ params }: { params: Promise<{ id: string }> }) {
  const t = useTranslations('Statements.detail');
  return (
    <div className="flex flex-col gap-4">
      <Link href="/statements" className={buttonVariants({ variant: 'ghost', size: 'sm', className: 'self-start' })}>
        <ArrowLeftIcon /> {t('allReports')}
      </Link>
      <Suspense fallback={<StatementSkeleton />}>
        <StatementSection params={params} />
      </Suspense>
    </div>
  );
}
