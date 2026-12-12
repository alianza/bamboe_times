'use server';

import { isValidObjectId } from 'mongoose';
import dbConnect from '../dbConnect';
import {
  AppError,
  getActionLocale,
  getActionTranslations,
  getErrorMessage,
  requireAuth,
  updateUserData
} from '../serverUtils';
import { redirect } from '@/i18n/navigation';
import { isDateKey } from '../commonUtils';
import { recalcStatement } from '../statementUtils';
import { unbilledEntryFilter } from '../data/entries';
import Entry from '@/models/Entry';
import Settings from '@/models/Settings';
import Statement from '@/models/Statement';
import { employerAssignmentFilter, getEmployers } from '../employers';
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
    if (!isDateKey(from) || !isDateKey(to)) throw new AppError('periodInvalid');
    if (from > to) throw new AppError('periodOrder');
    const { connection } = await dbConnect();
    const employers = getEmployers(await Settings.findOne(authQuery).lean());
    const requestedEmployerId = formData.get('employerId')?.toString() || null;
    const employerId = requestedEmployerId ?? employers[0]?.id ?? null;
    if (employerId && !employers.some(({ id }) => id === employerId)) throw new AppError('employerInvalid');
    statementId = await connection.transaction(async (session) => {
      const statement = new Statement({ ...authQuery, periodStart: from, periodEnd: to, employerId });
      await Entry.updateMany(
        {
          ...authQuery,
          date: { $gte: from, $lte: to },
          ...unbilledEntryFilter,
          ...employerAssignmentFilter(employerId, employers[0]?.id),
        },
        { statementId: statement._id },
        { session },
      );
      await recalcStatement(statement, session);
      return statement._id.toString();
    });
  } catch (error) {
    console.error(error);
    return { success: false, error: await getErrorMessage(error) };
  }

  updateUserData(authQuery.userId, 'statements', 'entries');
  return redirect({ href: `/statements/${statementId}`, locale: await getActionLocale() });
}

/**
 * Add the unreported entries in the period of a draft statement to it
 */
export async function syncStatement(id: string): Promise<ActionResult> {
  const { authQuery } = await requireAuth();

  try {
    if (!isValidObjectId(id)) throw new AppError('statementNotFound');
    const { connection } = await dbConnect();
    const employers = getEmployers(await Settings.findOne(authQuery).lean());
    const modifiedCount = await connection.transaction(async (session) => {
      const statement = await Statement.findOne({ _id: id, ...authQuery }).session(session);
      if (!statement) throw new AppError('statementNotFound');
      if (statement.status !== STATEMENT_STATUSES.draft) throw new AppError('onlyDraftsChangeable');

      const { modifiedCount } = await Entry.updateMany(
        {
          ...authQuery,
          date: { $gte: statement.periodStart, $lte: statement.periodEnd },
          ...unbilledEntryFilter,
          ...employerAssignmentFilter(statement.employerId, employers[0]?.id),
        },
        { statementId: statement._id },
        { session },
      );
      await recalcStatement(statement, session);
      return modifiedCount;
    });

    updateUserData(authQuery.userId, 'statements', 'entries');
    const t = await getActionTranslations('Actions');
    return { success: true, message: t('entriesAdded', { count: modifiedCount }) };
  } catch (error) {
    console.error(error);
    return { success: false, error: await getErrorMessage(error) };
  }
}

/**
 * Move a statement to another status (draft -> sent -> paid, or back)
 */
export async function setStatementStatus(id: string, status: StatementStatus): Promise<ActionResult> {
  const { authQuery } = await requireAuth();

  try {
    if (!isValidObjectId(id)) throw new AppError('statementNotFound');
    const { connection } = await dbConnect();
    await connection.transaction(async (session) => {
      const statement = await Statement.findOne({ _id: id, ...authQuery }).session(session);
      if (!statement) throw new AppError('statementNotFound');

      const allowed: readonly StatementStatus[] = STATEMENT_TRANSITIONS[statement.status];
      if (!allowed.includes(status)) throw new AppError('statusTransition', { from: statement.status, to: status });

      if (status === STATEMENT_STATUSES.draft) statement.sentAt = null;
      if (status === STATEMENT_STATUSES.sent && statement.status === STATEMENT_STATUSES.draft)
        statement.sentAt = new Date();
      if (status === STATEMENT_STATUSES.sent && statement.status === STATEMENT_STATUSES.paid) statement.paidAt = null;
      if (status === STATEMENT_STATUSES.paid) statement.paidAt = new Date();

      statement.status = status;
      await statement.save({ session });
    });

    updateUserData(authQuery.userId, 'statements');
    const t = await getActionTranslations('Actions');
    return { success: true, message: t('statusChanged', { status }) };
  } catch (error) {
    console.error(error);
    return { success: false, error: await getErrorMessage(error) };
  }
}

/**
 * Delete a draft statement; its entries become unreported again
 */
export async function deleteStatement(id: string): Promise<ActionResult> {
  const { authQuery } = await requireAuth();

  try {
    if (!isValidObjectId(id)) throw new AppError('statementNotFound');
    const { connection } = await dbConnect();
    const modifiedCount = await connection.transaction(async (session) => {
      const statement = await Statement.findOne({ _id: id, ...authQuery }).session(session);
      if (!statement) throw new AppError('statementNotFound');
      if (statement.status !== STATEMENT_STATUSES.draft) throw new AppError('onlyDraftsDeletable');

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
    return { success: false, error: await getErrorMessage(error) };
  }

  updateUserData(authQuery.userId, 'statements', 'entries');
  return redirect({ href: '/statements', locale: await getActionLocale() });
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
    if (!isValidObjectId(id)) throw new AppError('statementNotFound');
    const note = formData.get('note')?.toString().trim() || null;
    const statement = await Statement.findOneAndUpdate({ _id: id, ...authQuery }, { note }, { runValidators: true });
    if (!statement) throw new AppError('statementNotFound');

    updateUserData(authQuery.userId, 'statements');
    const t = await getActionTranslations('Actions');
    return { success: true, message: t('noteSaved') };
  } catch (error) {
    console.error(error);
    return { success: false, error: await getErrorMessage(error) };
  }
}
