'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { CalendarRangeIcon, Loader2Icon } from 'lucide-react';
import type { DateRange } from 'react-day-picker';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useToday } from '@/hooks/use-today';
import { formatPeriod, fromDateKey, getRangePresets, toDateKey } from '@/lib/commonUtils';
import type { DateKey, ReportInterval } from '@/lib/types';

type RangePickerProps = { from?: DateKey; to?: DateKey; weekStartsOn: 0 | 1; interval: ReportInterval };

/**
 * Pick a report period with presets or a date range calendar. Stores the period in the URL.
 */
function RangePicker({ from, to, weekStartsOn, interval }: RangePickerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const [range, setRange] = useState<DateRange | undefined>(
    from && to ? { from: fromDateKey(from), to: fromDateKey(to) } : undefined,
  );

  // Presets depend on the user's current date, so compute them on the client only
  const todayKey = useToday();
  const presets = todayKey ? getRangePresets(fromDateKey(todayKey), weekStartsOn, interval) : [];

  const navigate = (newFrom: DateKey, newTo: DateKey) =>
    startTransition(() => router.replace(`/reports/new?from=${newFrom}&to=${newTo}`, { scroll: false }));

  const applyRange = () => {
    if (!range?.from) return;
    navigate(toDateKey(range.from), toDateKey(range.to ?? range.from));
    setOpen(false);
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        {presets.map((preset) => (
          <Button
            key={preset.label}
            variant={preset.from === from && preset.to === to ? 'default' : 'outline'}
            size="sm"
            onClick={() => {
              setRange({ from: fromDateKey(preset.from), to: fromDateKey(preset.to) });
              navigate(preset.from, preset.to);
            }}
          >
            {preset.label}
          </Button>
        ))}
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger render={<Button variant="outline" size="sm" />}>
            <CalendarRangeIcon /> Custom
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="range"
              selected={range}
              onSelect={setRange}
              weekStartsOn={weekStartsOn}
              defaultMonth={range?.from}
              numberOfMonths={1}
            />
            <div className="flex justify-end gap-2 border-t p-2">
              <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button size="sm" onClick={applyRange} disabled={!range?.from}>
                Apply
              </Button>
            </div>
          </PopoverContent>
        </Popover>
      </div>
      <p className={cn('flex items-center gap-2 text-sm', !from && 'text-muted-foreground')}>
        {isPending && <Loader2Icon className="size-4 animate-spin" />}
        {from && to ? formatPeriod(from, to) : 'Select a period to report'}
      </p>
    </div>
  );
}

export default RangePicker;
