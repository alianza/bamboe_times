import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { STATEMENT_STATUS_LABELS } from '@/models/constants/statementStatuses';
import type { EntryStatus } from '@/lib/types';

export const STATUS_DOT_CLASSES: Record<EntryStatus, string> = {
  planned: 'border border-dashed border-muted-foreground',
  unbilled: 'bg-status-unbilled',
  draft: 'bg-status-draft',
  sent: 'bg-status-sent',
  paid: 'bg-status-paid',
};

const STATUS_LABELS: Record<EntryStatus, string> = { ...STATEMENT_STATUS_LABELS, planned: 'Draft entry' };

export function StatusDot({ status, className }: { status: EntryStatus; className?: string }) {
  return (
    <span
      className={cn('inline-block size-2 shrink-0 rounded-full', STATUS_DOT_CLASSES[status], className)}
      aria-label={STATUS_LABELS[status]}
    />
  );
}

function StatusBadge({ status, className }: { status: EntryStatus; className?: string }) {
  return (
    <Badge variant="outline" className={cn('gap-1.5', className)}>
      <StatusDot status={status} />
      {STATUS_LABELS[status]}
    </Badge>
  );
}

export default StatusBadge;
