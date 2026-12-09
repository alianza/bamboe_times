import { useTranslations } from 'next-intl';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

// Loading placeholders shaped like the pages, used as Suspense fallbacks

const range = (length: number) => Array.from({ length }, (_, index) => index);

function Busy({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-4" aria-busy="true" aria-label={label}>
      {children}
    </div>
  );
}

function CardSkeleton({ lines = 3 }: { lines?: number }) {
  return (
    <Card>
      <CardHeader className="flex flex-col gap-2">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-4 w-56 max-w-full" />
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {range(lines).map((line) => (
          <Skeleton key={line} className="h-4" />
        ))}
      </CardContent>
    </Card>
  );
}

export function CalendarSkeleton() {
  const t = useTranslations('UI.loading');
  return (
    <Busy label={t('calendar')}>
      <div className="flex items-center gap-2">
        <Skeleton className="mr-auto h-7 w-40" />
        <Skeleton className="size-7" />
        <Skeleton className="size-7" />
      </div>
      {/* Mobile: list of days */}
      <div className="flex flex-col gap-2 sm:hidden">
        <Skeleton className="h-4 w-32" />
        <div className="overflow-hidden rounded-xl border">
          {range(7).map((day) => (
            <div key={day} className="flex min-h-12 items-center gap-3 px-3 py-2 not-last:border-b">
              <Skeleton className="size-10" />
              <Skeleton className="h-4 w-24" />
            </div>
          ))}
        </div>
      </div>
      {/* Desktop: month grid */}
      <div className="hidden overflow-hidden rounded-xl border sm:block">
        <div className="h-8 border-b bg-muted/50" />
        {range(5).map((week) => (
          <div key={week} className="grid grid-cols-7 not-last:border-b">
            {range(7).map((day) => (
              <div key={day} className="flex min-h-24 flex-col gap-1 p-2 not-last:border-r">
                <Skeleton className="size-6 rounded-full" />
              </div>
            ))}
          </div>
        ))}
      </div>
      <CardSkeleton lines={2} />
    </Busy>
  );
}

export function FormSkeleton({ fields = 4 }: { fields?: number }) {
  const t = useTranslations('UI.loading');
  return (
    <div className="flex flex-col gap-4" aria-busy="true" aria-label={t('form')}>
      <div className="grid gap-4 sm:grid-cols-2">
        {range(fields).map((field) => (
          <div key={field} className="flex flex-col gap-2">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-8" />
          </div>
        ))}
      </div>
      <Skeleton className="h-8 w-32" />
    </div>
  );
}

export function StatementsSkeleton() {
  const t = useTranslations('UI.loading');
  return (
    <Busy label={t('reports')}>
      <div className="grid grid-cols-2 gap-3">
        <Skeleton className="h-22 rounded-xl" />
        <Skeleton className="h-22 rounded-xl" />
      </div>
      <div className="flex gap-1">
        {range(4).map((filter) => (
          <Skeleton key={filter} className="h-7 w-16" />
        ))}
      </div>
      {range(4).map((row) => (
        <div key={row} className="flex items-center gap-3 rounded-xl border p-4">
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-4 w-48 max-w-full" />
            <Skeleton className="h-3 w-24" />
          </div>
          <Skeleton className="h-8 w-16" />
        </div>
      ))}
    </Busy>
  );
}

export function StatementSkeleton() {
  const t = useTranslations('UI.loading');
  return (
    <Busy label={t('report')}>
      <CardSkeleton lines={4} />
      <CardSkeleton lines={5} />
      <CardSkeleton lines={2} />
    </Busy>
  );
}

export function NewReportSkeleton() {
  const t = useTranslations('UI.loading');
  return (
    <Busy label={t('reportPeriod')}>
      <CardSkeleton lines={2} />
      <CardSkeleton lines={4} />
    </Busy>
  );
}
