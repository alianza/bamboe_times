'use client';

import { useTransition } from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { CheckCheckIcon, Loader2Icon, SendIcon, Trash2Icon, Undo2Icon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import ConfirmButton from '@/appComponents/common/ConfirmButton';
import { celebratePaid } from '@/appComponents/common/celebratePaid';
import { deleteStatement, setStatementStatus } from '@/lib/actions/statements';
import { useFormatters } from '@/lib/formatters';
import { STATEMENT_STATUSES } from '@/models/constants/statementStatuses';
import type { StatementData, StatementStatus } from '@/lib/types';

/**
 * Buttons to move a statement through its statuses: draft -> sent -> paid (and back)
 */
function StatusActions({ statement }: { statement: StatementData }) {
  const [isPending, startTransition] = useTransition();
  const t = useTranslations('Statements.statusActions');
  const f = useFormatters();
  const { id, status } = statement;

  const changeStatus = (newStatus: StatementStatus) =>
    startTransition(async () => {
      const result = await setStatementStatus(id, newStatus);
      if (result.success) toast.success(result.message);
      else toast.error(result.error);
    });

  const spinner = isPending && <Loader2Icon className="animate-spin" />;

  return (
    <div className="flex flex-wrap gap-2">
      {status === STATEMENT_STATUSES.draft && (
        <>
          <Button onClick={() => changeStatus(STATEMENT_STATUSES.sent)} disabled={isPending}>
            {spinner || <SendIcon />} {t('markAsSent')}
          </Button>
          <ConfirmButton
            variant="ghost"
            title={t('deleteDraftTitle')}
            description={t('deleteDraftDescription')}
            confirmLabel={t('delete')}
            destructive
            action={() => deleteStatement(id)}
          >
            <Trash2Icon /> {t('deleteDraft')}
          </ConfirmButton>
        </>
      )}
      {status === STATEMENT_STATUSES.sent && (
        <>
          <ConfirmButton
            title={t('markAsPaidTitle')}
            description={t('markAsPaidDescription', { amount: f.cents(statement.totals.totalCents) })}
            confirmLabel={t('markAsPaidConfirm')}
            action={async () => {
              const result = await setStatementStatus(id, STATEMENT_STATUSES.paid);
              if (result.success) celebratePaid();
              return result;
            }}
          >
            <CheckCheckIcon /> {t('markAsPaid')}
          </ConfirmButton>
          <Button variant="ghost" onClick={() => changeStatus(STATEMENT_STATUSES.draft)} disabled={isPending}>
            {spinner || <Undo2Icon />} {t('backToDraft')}
          </Button>
        </>
      )}
      {status === STATEMENT_STATUSES.paid && (
        <ConfirmButton
          variant="ghost"
          title={t('markAsNotPaidTitle')}
          description={t('markAsNotPaidDescription')}
          confirmLabel={t('markAsNotPaid')}
          action={() => setStatementStatus(id, STATEMENT_STATUSES.sent)}
        >
          <Undo2Icon /> {t('markAsNotPaid')}
        </ConfirmButton>
      )}
    </div>
  );
}

export default StatusActions;
