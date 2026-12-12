import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useTranslations } from 'next-intl';
import { calcEntryEarnings } from '@/lib/commonUtils';
import { useFormatters } from '@/lib/formatters';
import { ENTRY_TYPES } from '@/models/constants/entryTypes';
import type { EntryData, Totals } from '@/lib/types';

/**
 * Table of the entries in a report, with the totals as footer
 */
function EntriesTable({ entries, totals }: { entries: EntryData[]; totals: Totals }) {
  const t = useTranslations('Statements.table');
  const f = useFormatters();
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{t('date')}</TableHead>
          <TableHead>{t('details')}</TableHead>
          <TableHead className="text-right">{t('earned')}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {entries.map((entry) => (
          <TableRow key={entry.id}>
            <TableCell className="align-top whitespace-nowrap">{f.dateKey(entry.date)}</TableCell>
            <TableCell className="whitespace-normal">
              {entry.type === ENTRY_TYPES.hours ? (
                <>
                  {f.entryHours(entry)} × {f.cents(entry.hourlyRateCents ?? 0)}
                </>
              ) : (
                <>
                  {entry.description || t('treatment')}{' '}
                  <span className="text-muted-foreground">
                    ({f.cents(entry.amountCents ?? 0)} × {entry.cutPercent}%)
                  </span>
                </>
              )}
              {entry.note && <p className="text-xs text-muted-foreground">{entry.note}</p>}
            </TableCell>
            <TableCell className="text-right align-top tabular-nums">{f.cents(calcEntryEarnings(entry))}</TableCell>
          </TableRow>
        ))}
      </TableBody>
      <TableFooter>
        {totals.totalHours > 0 && (
          <TableRow>
            <TableCell colSpan={2} className="whitespace-normal">
              {t('hours', { hours: f.hours(totals.totalHours) })}
            </TableCell>
            <TableCell className="text-right tabular-nums">{f.cents(totals.hoursPayCents)}</TableCell>
          </TableRow>
        )}
        {totals.treatmentCount > 0 && (
          <TableRow>
            <TableCell colSpan={2}>
              {t('treatments', { count: totals.treatmentCount, gross: f.cents(totals.treatmentGrossCents) })}
            </TableCell>
            <TableCell className="text-right tabular-nums">{f.cents(totals.treatmentEarningsCents)}</TableCell>
          </TableRow>
        )}
        <TableRow className="text-base font-semibold">
          <TableCell colSpan={2}>{t('total')}</TableCell>
          <TableCell className="text-right tabular-nums">{f.cents(totals.totalCents)}</TableCell>
        </TableRow>
      </TableFooter>
    </Table>
  );
}

export default EntriesTable;
