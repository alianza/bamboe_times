import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { STATEMENT_STATUS_LABELS } from '@/models/constants/statementStatuses';
import type { EntryStatus } from '@/lib/types';

export const STATUS_DOT_CLASSES: Record<EntryStatus, string> = {
  unbilled: 'bg-status-unbilled',
  draft: 'bg-status-draft',
  sent: 'bg-status-sent',
  paid: 'bg-status-paid',
};

export function StatusDot({ status, className }: { status: EntryStatus; className?: string }) {
  return (
    <span
      className={cn('inline-block size-2 shrink-0 rounded-full', STATUS_DOT_CLASSES[status], className)}
      aria-label={STATEMENT_STATUS_LABELS[status]}
    />
  );
}

function StatusBadge({ status, className }: { status: EntryStatus; className?: string }) {
  return (
    <Badge variant="outline" className={cn('gap-1.5', className)}>
      <StatusDot status={status} />
      {STATEMENT_STATUS_LABELS[status]}
    </Badge>
  );
}

export default StatusBadge;
