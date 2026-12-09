'use server';

import { isValidObjectId } from 'mongoose';
import { redirect } from 'next/navigation';
import dbConnect from '../dbConnect';
import { getErrorMessage, requireAuth, updateUserData } from '../serverUtils';
import { isDateKey } from '../commonUtils';
import { recalcStatement } from '../statementUtils';
import { unbilledEntryFilter } from '../data/entries';
import Entry from '@/models/Entry';
import Statement from '@/models/Statement';
import { STATEMENT_STATUSES, STATEMENT_TRANSITIONS } from '@/models/constants/statementStatuses';
import type { ActionResult, ActionState, StatementStatus } from '../types';

/**
 * Create a draft statement of all unreported entries in a period
 */
export async function createStatement(_prevState: ActionState, formData: FormData): Promise<ActionResult> {
  const { authQuery } = await requireAuth();

  let statementId: string;

  try {
    const from = formData.get('from');
    const to = formData.get('to');
    if (!isDateKey(from) || !isDateKey(to)) throw new Error('Please select a valid period');
    if (from > to) throw new Error('The start of the period must be before the end');

    const { connection } = await dbConnect();
    statementId = await connection.transaction(async (session) => {
      const statement = new Statement({ ...authQuery, periodStart: from, periodEnd: to });
      await Entry.updateMany(
        { ...authQuery, date: { $gte: from, $lte: to }, ...unbilledEntryFilter },
        { statementId: statement._id },
        { session },
      );
      await recalcStatement(statement, session);
      return statement._id.toString();
    });
  } catch (error) {
    console.error(error);
    return { success: false, error: getErrorMessage(error) };
  }

  updateUserData(authQuery.userId, 'statements', 'entries');
  redirect(`/statements/${statementId}`);
}

/**
 * Add the unreported entries in the period of a draft statement to it
 */
export async function syncStatement(id: string): Promise<ActionResult> {
  const { authQuery } = await requireAuth();

  try {
    if (!isValidObjectId(id)) throw new Error('Statement not found');
    const { connection } = await dbConnect();
    const modifiedCount = await connection.transaction(async (session) => {
      const statement = await Statement.findOne({ _id: id, ...authQuery }).session(session);
      if (!statement) throw new Error('Statement not found');
      if (statement.status !== STATEMENT_STATUSES.draft) throw new Error('Only draft statements can be changed');

      const { modifiedCount } = await Entry.updateMany(
        { ...authQuery, date: { $gte: statement.periodStart, $lte: statement.periodEnd }, ...unbilledEntryFilter },
        { statementId: statement._id },
        { session },
      );
      await recalcStatement(statement, session);
      return modifiedCount;
    });

    updateUserData(authQuery.userId, 'statements', 'entries');
    return { success: true, message: `Added ${modifiedCount} entr${modifiedCount === 1 ? 'y' : 'ies'}` };
  } catch (error) {
    console.error(error);
    return { success: false, error: getErrorMessage(error) };
  }
}

const STATUS_MESSAGES: Record<StatementStatus, string> = {
  draft: 'Statement reverted to draft',
  sent: 'Statement marked as sent',
  paid: 'Statement marked as paid 🎉',
};

/**
 * Move a statement to another status (draft -> sent -> paid, or back)
 */
export async function setStatementStatus(id: string, status: StatementStatus): Promise<ActionResult> {
  const { authQuery } = await requireAuth();

  try {
    if (!isValidObjectId(id)) throw new Error('Statement not found');
    const { connection } = await dbConnect();
    await connection.transaction(async (session) => {
      const statement = await Statement.findOne({ _id: id, ...authQuery }).session(session);
      if (!statement) throw new Error('Statement not found');

      const allowed: readonly StatementStatus[] = STATEMENT_TRANSITIONS[statement.status];
      if (!allowed.includes(status)) throw new Error(`A ${statement.status} statement cannot be marked as ${status}`);

      if (status === STATEMENT_STATUSES.draft) statement.sentAt = null;
      if (status === STATEMENT_STATUSES.sent && statement.status === STATEMENT_STATUSES.draft)
        statement.sentAt = new Date();
      if (status === STATEMENT_STATUSES.sent && statement.status === STATEMENT_STATUSES.paid) statement.paidAt = null;
      if (status === STATEMENT_STATUSES.paid) statement.paidAt = new Date();

      statement.status = status;
      await statement.save({ session });
    });

    updateUserData(authQuery.userId, 'statements');
    return { success: true, message: STATUS_MESSAGES[status] };
  } catch (error) {
    console.error(error);
    return { success: false, error: getErrorMessage(error) };
  }
}

/**
 * Delete a draft statement; its entries become unreported again
 */
export async function deleteStatement(id: string): Promise<ActionResult> {
  const { authQuery } = await requireAuth();

  try {
    if (!isValidObjectId(id)) throw new Error('Statement not found');
    const { connection } = await dbConnect();
    const modifiedCount = await connection.transaction(async (session) => {
      const statement = await Statement.findOne({ _id: id, ...authQuery }).session(session);
      if (!statement) throw new Error('Statement not found');
      if (statement.status !== STATEMENT_STATUSES.draft) throw new Error('Only draft statements can be deleted');

      const { modifiedCount } = await Entry.updateMany(
        { ...authQuery, statementId: statement._id },
        { statementId: null },
        { session },
      );
      await statement.deleteOne({ session });
      return modifiedCount;
    });
    console.info(`Deleted statement ${id}, released ${modifiedCount} entr${modifiedCount === 1 ? 'y' : 'ies'}`);
  } catch (error) {
    console.error(error);
    return { success: false, error: getErrorMessage(error) };
  }

  updateUserData(authQuery.userId, 'statements', 'entries');
  redirect('/statements');
}

/**
 * Update the note of a statement
 */
export async function updateStatementNote(
  id: string,
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionResult> {
  await dbConnect();
  const { authQuery } = await requireAuth();

  try {
    if (!isValidObjectId(id)) throw new Error('Statement not found');
    const note = formData.get('note')?.toString().trim() || null;
    const statement = await Statement.findOneAndUpdate({ _id: id, ...authQuery }, { note }, { runValidators: true });
    if (!statement) throw new Error('Statement not found');

    updateUserData(authQuery.userId, 'statements');
    return { success: true, message: 'Note saved' };
  } catch (error) {
    console.error(error);
    return { success: false, error: getErrorMessage(error) };
  }
}
