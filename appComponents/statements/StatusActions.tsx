'use client';

import { useTransition } from 'react';
import { toast } from 'sonner';
import { CheckCheckIcon, Loader2Icon, SendIcon, Trash2Icon, Undo2Icon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import ConfirmButton from '@/appComponents/common/ConfirmButton';
import { celebratePaid } from '@/appComponents/common/celebratePaid';
import { deleteStatement, setStatementStatus } from '@/lib/actions/statements';
import { formatCents } from '@/lib/commonUtils';
import { STATEMENT_STATUSES } from '@/models/constants/statementStatuses';
import type { StatementData, StatementStatus } from '@/lib/types';

/**
 * Buttons to move a statement through its statuses: draft -> sent -> paid (and back)
 */
function StatusActions({ statement }: { statement: StatementData }) {
  const [isPending, startTransition] = useTransition();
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
            {spinner || <SendIcon />} Mark as sent
          </Button>
          <ConfirmButton
            variant="ghost"
            title="Delete this draft?"
            description="The entries stay in your calendar and can be added to a new report."
            confirmLabel="Delete"
            destructive
            action={() => deleteStatement(id)}
          >
            <Trash2Icon /> Delete draft
          </ConfirmButton>
        </>
      )}
      {status === STATEMENT_STATUSES.sent && (
        <>
          <ConfirmButton
            title="Mark as paid?"
            description={`Did you receive ${formatCents(statement.totals.totalCents)} for this period?`}
            confirmLabel="Yes, mark as paid"
            action={async () => {
              const result = await setStatementStatus(id, STATEMENT_STATUSES.paid);
              if (result.success) celebratePaid();
              return result;
            }}
          >
            <CheckCheckIcon /> Mark as paid
          </ConfirmButton>
          <Button variant="ghost" onClick={() => changeStatus(STATEMENT_STATUSES.draft)} disabled={isPending}>
            {spinner || <Undo2Icon />} Back to draft
          </Button>
        </>
      )}
      {status === STATEMENT_STATUSES.paid && (
        <ConfirmButton
          variant="ghost"
          title="Mark as not paid?"
          description="The report goes back to sent, as if the payment hasn't been received yet."
          confirmLabel="Mark as not paid"
          action={() => setStatementStatus(id, STATEMENT_STATUSES.sent)}
        >
          <Undo2Icon /> Mark as not paid
        </ConfirmButton>
      )}
    </div>
  );
}

export default StatusActions;
