import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { useTranslations } from 'next-intl';
import type { EntryStatus } from '@/lib/types';

export const STATUS_DOT_CLASSES: Record<EntryStatus, string> = {
  planned: 'border border-dashed border-muted-foreground',
  unbilled: 'bg-status-unbilled',
  draft: 'bg-status-draft',
  sent: 'bg-status-sent',
  paid: 'bg-status-paid',
};

export function StatusDot({ status, className }: { status: EntryStatus; className?: string }) {
  const t = useTranslations('Common.statementStatus');
  return (
    <span
      className={cn('inline-block size-2 shrink-0 rounded-full', STATUS_DOT_CLASSES[status], className)}
      aria-label={t(status)}
    />
  );
}

function StatusBadge({ status, className }: { status: EntryStatus; className?: string }) {
  const t = useTranslations('Common.statementStatus');
  return (
    <Badge variant="outline" className={cn('gap-1.5', className)}>
      <StatusDot status={status} />
      {t(status)}
    </Badge>
  );
}

export default StatusBadge;
