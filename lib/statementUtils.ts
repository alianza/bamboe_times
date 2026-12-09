import 'server-only';
import { calcTotals } from './commonUtils';
import type { AuthQuery } from './serverUtils';
import Entry from '@/models/Entry';
import Statement from '@/models/Statement';

/**
 * Recalculate the entries & totals of a statement from the entries linked to it.
 * Deletes the statement when no entries are left.
 * Only call after authorizing the user.
 * @returns The updated statement, or null when it was deleted
 */
export async function recalcStatement(statementId: string, authQuery: AuthQuery) {
  const entries = await Entry.find({ ...authQuery, statementId })
    .sort({ date: 1 })
    .lean();

  if (!entries.length) {
    await Statement.deleteOne({ _id: statementId, ...authQuery });
    return null;
  }

  return Statement.findOneAndUpdate(
    { _id: statementId, ...authQuery },
    { entryIds: entries.map(({ _id }) => _id), totals: calcTotals(entries) },
    { returnDocument: 'after' },
  );
}
