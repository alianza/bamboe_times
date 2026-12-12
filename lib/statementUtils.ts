import 'server-only';
import type { ClientSession, HydratedDocument } from 'mongoose';
import { calcTotals } from './commonUtils';
import { AppError } from './serverUtils';
import Entry from '@/models/Entry';
import type { IStatement } from '@/models/Statement';

/**
 * Save the totals of an authorized draft in the same transaction as its entry changes.
 * Deletes an existing draft when its last entry is removed.
 */
export async function recalcStatement(statement: HydratedDocument<IStatement>, session: ClientSession) {
  const entries = await Entry.find({ userId: statement.userId, statementId: statement._id }).session(session).lean();

  if (!entries.length) {
    if (statement.isNew) throw new AppError('noUnreportedEntries');
    await statement.deleteOne({ session });
    return;
  }

  statement.totals = calcTotals(entries);
  // Even unchanged totals must write the report so a concurrent status change conflicts with the entry edit.
  statement.markModified('totals');
  await statement.save({ session });
}
