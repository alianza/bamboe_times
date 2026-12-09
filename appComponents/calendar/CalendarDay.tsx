import { StatusDot } from '@/appComponents/common/StatusBadge';
import { formatCents, formatDateKey, formatHours, sOrNoS } from '@/lib/commonUtils';
import type { DateKey, EntryStatus, Totals } from '@/lib/types';
import { cn } from '@/lib/utils';

export function CalendarWeekdays({ week }: { week: DateKey[] }) {
  return (
    <div className="grid grid-cols-7 border-b bg-muted/50 text-center text-xs font-medium text-muted-foreground">
      {week.map((date) => (
        <div key={date} className="py-2">
          {formatDateKey(date, 'EEEEEE')}
        </div>
      ))}
    </div>
  );
}

type CalendarDayProps = {
  date: DateKey;
  totals: Totals | null;
  status?: EntryStatus;
  draftCount?: number;
  variant: 'row' | 'cell';
  today?: boolean;
  inMonth?: boolean;
  inPeriod?: boolean;
  selected?: boolean;
  className?: string;
  onSelect: (date: DateKey) => void;
};

export function CalendarDay({
  date,
  totals,
  status,
  draftCount = 0,
  variant,
  today,
  inMonth = true,
  inPeriod,
  selected,
  className,
  onSelect,
}: CalendarDayProps) {
  const isRow = variant === 'row';
  const draftLabel = draftCount > 0 ? `${draftCount} draft${sOrNoS(draftCount)}` : null;
  const details = [
    totals && totals.totalHours > 0 && formatHours(totals.totalHours),
    totals && totals.treatmentCount > 0 && `${totals.treatmentCount} treatment${sOrNoS(totals.treatmentCount)}`,
    draftLabel,
  ];
  const dayStatus = status ?? (draftCount > 0 ? 'planned' : undefined);

  return (
    <button
      type="button"
      onClick={() => onSelect(date)}
      className={cn(
        'transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:outline-none',
        isRow
          ? 'flex min-h-12 w-full items-center gap-3 px-3 py-2 text-left'
          : 'flex min-w-0 flex-col items-stretch gap-0.5 text-left not-last:border-r',
        !inMonth && 'bg-muted/30 text-muted-foreground',
        inPeriod && 'bg-primary/5',
        selected && 'bg-primary/10 ring-1 ring-primary/50 ring-inset',
        className,
      )}
      aria-label={`${formatDateKey(date, 'EEEE d MMMM')}${totals ? `, ${formatCents(totals.totalCents)}` : ''}${draftLabel ? `, ${draftLabel}` : ''}`}
      aria-pressed={selected}
    >
      {isRow ? (
        <>
          <span
            className={cn(
              'flex size-10 shrink-0 flex-col items-center justify-center rounded-lg leading-none',
              today ? 'bg-primary text-primary-foreground' : 'text-muted-foreground',
            )}
          >
            <span className="text-[0.65rem] uppercase">{formatDateKey(date, 'EEE')}</span>
            <span className={cn('text-base font-semibold', !today && 'text-foreground')}>{Number(date.slice(8))}</span>
          </span>
          <span className="min-w-0 flex-1 truncate text-sm text-muted-foreground">
            {details.filter(Boolean).join(' · ')}
          </span>
          {(totals || dayStatus) && (
            <span className="flex items-center gap-2">
              {totals && <span className="font-semibold tabular-nums">{formatCents(totals.totalCents)}</span>}
              {dayStatus && <StatusDot status={dayStatus} />}
            </span>
          )}
        </>
      ) : (
        <>
          <span className="flex items-center justify-between">
            <span
              className={cn(
                'flex size-6 items-center justify-center rounded-full text-xs sm:text-sm',
                today && 'bg-primary font-semibold text-primary-foreground',
              )}
            >
              {Number(date.slice(8))}
            </span>
            {dayStatus && <StatusDot status={dayStatus} />}
          </span>
          {totals && (
            <span className="truncate text-[0.65rem] font-semibold tabular-nums sm:text-xs">
              {formatCents(totals.totalCents)}
            </span>
          )}
          {totals && totals.totalHours > 0 && (
            <span className="truncate text-xs text-muted-foreground">{formatHours(totals.totalHours)}</span>
          )}
          {totals && totals.treatmentCount > 0 && (
            <span className="truncate text-xs text-muted-foreground">{totals.treatmentCount} ✂</span>
          )}
          {draftLabel && <span className="truncate text-xs text-muted-foreground">{draftLabel}</span>}
        </>
      )}
    </button>
  );
}
