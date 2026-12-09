'use client';

import { useActionState } from 'react';
import { Textarea } from '@/components/ui/textarea';
import SubmitButton from '@/appComponents/common/SubmitButton';
import { useActionToast } from '@/lib/customHooks';
import { updateStatementNote } from '@/lib/actions/statements';

function StatementNoteForm({ id, note }: { id: string; note: string | null }) {
  const [state, formAction, isPending] = useActionState(updateStatementNote.bind(null, id), null);
  useActionToast(state);

  return (
    <form action={formAction} className="flex flex-col gap-2">
      <Textarea
        name="note"
        defaultValue={note ?? ''}
        rows={2}
        placeholder="E.g. paid in cash, or a remark for your employer"
        aria-label="Note"
      />
      <SubmitButton pending={isPending} variant="outline" size="sm" className="self-end">
        Save note
      </SubmitButton>
    </form>
  );
}

export default StatementNoteForm;
