'use client';

import { useActionState } from 'react';
import { FilePlus2Icon } from 'lucide-react';
import SubmitButton from '@/appComponents/common/SubmitButton';
import { useActionToast } from '@/lib/customHooks';
import { createStatement } from '@/lib/actions/statements';
import type { DateKey } from '@/lib/types';

function CreateStatementForm({ from, to }: { from: DateKey; to: DateKey }) {
  const [state, formAction, isPending] = useActionState(createStatement, null);
  useActionToast(state);

  return (
    <form action={formAction}>
      <input type="hidden" name="from" value={from} />
      <input type="hidden" name="to" value={to} />
      <SubmitButton pending={isPending} className="w-full sm:w-auto">
        <FilePlus2Icon /> Create report
      </SubmitButton>
    </form>
  );
}

export default CreateStatementForm;
