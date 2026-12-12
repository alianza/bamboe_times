'use client';

import { useActionState } from 'react';
import { useTranslations } from 'next-intl';
import { Textarea } from '@/components/ui/textarea';
import SubmitButton from '@/appComponents/common/SubmitButton';
import { useActionToast } from '@/lib/customHooks';
import { updateStatementNote } from '@/lib/actions/statements';

function StatementNoteForm({ id, note }: { id: string; note: string | null }) {
  const [state, formAction, isPending] = useActionState(updateStatementNote.bind(null, id), null);
  useActionToast(state);
  const t = useTranslations('Statements.noteForm');

  return (
    <form action={formAction} className="flex flex-col gap-2">
      <Textarea name="note" defaultValue={note ?? ''} rows={2} placeholder={t('placeholder')} aria-label={t('label')} />
      <SubmitButton pending={isPending} variant="outline" size="sm" className="self-end">
        {t('save')}
      </SubmitButton>
    </form>
  );
}

export default StatementNoteForm;
