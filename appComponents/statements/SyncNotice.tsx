'use client';

import { useTransition } from 'react';
import { toast } from 'sonner';
import { Loader2Icon, RefreshCwIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { syncStatement } from '@/lib/actions/statements';

/**
 * Notice for drafts when new unreported entries were added in their period
 */
function SyncNotice({ id, count }: { id: string; count: number }) {
  const [isPending, startTransition] = useTransition();

  const sync = () =>
    startTransition(async () => {
      const result = await syncStatement(id);
      if (result.success) toast.success(result.message);
      else toast.error(result.error);
    });

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-lg border border-status-unbilled/50 bg-status-unbilled/10 p-3 text-sm">
      <p className="flex-1">
        {count} new entr{count === 1 ? 'y' : 'ies'} in this period {count === 1 ? "isn't" : "aren't"} in this report
        yet.
      </p>
      <Button size="sm" variant="outline" onClick={sync} disabled={isPending}>
        {isPending ? <Loader2Icon className="animate-spin" /> : <RefreshCwIcon />} Add to report
      </Button>
    </div>
  );
}

export default SyncNotice;
