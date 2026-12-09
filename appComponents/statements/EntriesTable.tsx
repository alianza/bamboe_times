import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { calcEntryEarnings, formatCents, formatDateKey, formatEntryHours, formatHours } from '@/lib/commonUtils';
import { ENTRY_TYPES } from '@/models/constants/entryTypes';
import type { EntryData, Totals } from '@/lib/types';

/**
 * Table of the entries in a report, with the totals as footer
 */
function EntriesTable({ entries, totals }: { entries: EntryData[]; totals: Totals }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Date</TableHead>
          <TableHead>Details</TableHead>
          <TableHead className="text-right">Earned</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {entries.map((entry) => (
          <TableRow key={entry.id}>
            <TableCell className="align-top whitespace-nowrap">{formatDateKey(entry.date)}</TableCell>
            <TableCell className="whitespace-normal">
              {entry.type === ENTRY_TYPES.hours ? (
                <>
                  {formatEntryHours(entry)} × {formatCents(entry.hourlyRateCents ?? 0)}
                </>
              ) : (
                <>
                  {entry.description || 'Treatment'}{' '}
                  <span className="text-muted-foreground">
                    ({formatCents(entry.amountCents ?? 0)} × {entry.cutPercent}%)
                  </span>
                </>
              )}
              {entry.note && <p className="text-xs text-muted-foreground">{entry.note}</p>}
            </TableCell>
            <TableCell className="text-right align-top tabular-nums">{formatCents(calcEntryEarnings(entry))}</TableCell>
          </TableRow>
        ))}
      </TableBody>
      <TableFooter>
        {totals.totalHours > 0 && (
          <TableRow>
            <TableCell colSpan={2} className="whitespace-normal">
              Hours: {formatHours(totals.totalHours)}
            </TableCell>
            <TableCell className="text-right tabular-nums">{formatCents(totals.hoursPayCents)}</TableCell>
          </TableRow>
        )}
        {totals.treatmentCount > 0 && (
          <TableRow>
            <TableCell colSpan={2}>
              Treatments: {totals.treatmentCount} ({formatCents(totals.treatmentGrossCents)} gross)
            </TableCell>
            <TableCell className="text-right tabular-nums">{formatCents(totals.treatmentEarningsCents)}</TableCell>
          </TableRow>
        )}
        <TableRow className="text-base font-semibold">
          <TableCell colSpan={2}>Total</TableCell>
          <TableCell className="text-right tabular-nums">{formatCents(totals.totalCents)}</TableCell>
        </TableRow>
      </TableFooter>
    </Table>
  );
}

export default EntriesTable;
