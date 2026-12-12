'use client';

import { useTransition } from 'react';
import { toast } from 'sonner';
import { Loader2Icon, RefreshCwIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { syncStatement } from '@/lib/actions/statements';

/**
 * Notice for drafts when new unreported entries were added in their period
 */
function SyncNotice({ id, count }: { id: string; count: number }) {
  const [isPending, startTransition] = useTransition();
  const t = useTranslations('Statements.sync');

  const sync = () =>
    startTransition(async () => {
      const result = await syncStatement(id);
      if (result.success) toast.success(result.message);
      else toast.error(result.error);
    });

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-lg border border-status-unbilled/50 bg-status-unbilled/10 p-3 text-sm">
      <p className="flex-1">{t('notice', { count })}</p>
      <Button size="sm" variant="outline" onClick={sync} disabled={isPending}>
        {isPending ? <Loader2Icon className="animate-spin" /> : <RefreshCwIcon />} {t('add')}
      </Button>
    </div>
  );
}

export default SyncNotice;
