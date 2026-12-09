'use server';

import { isValidObjectId, type ClientSession, type Types } from 'mongoose';
import dbConnect from '../dbConnect';
import {
  AppError,
  getActionTranslations,
  getErrorMessage,
  requireAuth,
  updateUserData,
  type AuthQuery,
} from '../serverUtils';
import { calcShiftHours, isDateKey, parseDecimal, parseEuroToCents, parseHours } from '../commonUtils';
import { recalcStatement } from '../statementUtils';
import { toEntryData } from '../data/entries';
import Entry from '@/models/Entry';
import Statement from '@/models/Statement';
import { TIME_REGEX } from '@/models/constants/common';
import { ENTRY_TYPES, ENTRY_TYPES_ENUM, HOURS_MODES } from '@/models/constants/entryTypes';
import { STATEMENT_STATUSES } from '@/models/constants/statementStatuses';
import type { ActionResult, ActionState, EntryData, EntryType } from '../types';

/**
 * Throws if the entry belongs to a statement that has been sent or paid
 */
async function getEditableStatement(statementId: Types.ObjectId | null, authQuery: AuthQuery, session: ClientSession) {
  if (!statementId) return null;
  const statement = await Statement.findOne({ _id: statementId, ...authQuery }).session(session);
  if (!statement) return null;
  if (statement.status !== STATEMENT_STATUSES.draft) {
    throw new AppError('entryLocked', { status: statement.status });
  }
  return statement;
}

/**
 * Parse the start time, end time & break of an hours entry and calculate the hours from them
 */
function parseShift(formData: FormData) {
  const startTime = formData.get('startTime')?.toString() ?? '';
  const endTime = formData.get('endTime')?.toString() ?? '';
  if (!TIME_REGEX.test(startTime) || !TIME_REGEX.test(endTime)) {
    throw new AppError('shiftTimesInvalid');
  }

  const breakInput = formData.get('breakMinutes')?.toString().trim();
  const breakMinutes = breakInput ? Number(breakInput) : 0;
  if (!Number.isInteger(breakMinutes) || breakMinutes < 0) throw new AppError('breakInvalid');

  const hours = calcShiftHours(startTime, endTime, breakMinutes);
  if (hours == null) throw new AppError('breakTooLong');
  return { hours, startTime, endTime, breakMinutes: breakMinutes || null };
}

/**
 * Create or update an entry (when an "id" is given) from form data
 */
export async function saveEntry(
  _prevState: ActionState<EntryData>,
  formData: FormData,
): Promise<ActionResult<EntryData>> {
  const { authQuery } = await requireAuth();

  try {
    const id = formData.get('id')?.toString() || null;
    const type = formData.get('type') as EntryType;
    const date = formData.get('date');
    const note = formData.get('note')?.toString().trim() || null;

    if (!ENTRY_TYPES_ENUM.includes(type)) throw new AppError('entryTypeInvalid');
    if (!isDateKey(date)) throw new AppError('dateInvalid');

    const fields: Record<string, unknown> = { type, date, note };

    if (type === ENTRY_TYPES.hours) {
      const shift =
        formData.get('hoursMode') === HOURS_MODES.times
          ? parseShift(formData)
          : { hours: parseHours(formData.get('hours')), startTime: null, endTime: null, breakMinutes: null };
      if (shift.hours == null || shift.hours <= 0) throw new AppError('hoursInvalid');
      const rate = parseEuroToCents(formData.get('hourlyRate'));
      if (rate == null) throw new AppError('hourlyRateInvalid');
      Object.assign(fields, { ...shift, hourlyRateCents: rate });
    } else {
      const amountCents = parseEuroToCents(formData.get('amount'));
      if (amountCents == null) throw new AppError('amountInvalid');
      const cut = parseDecimal(formData.get('cutPercent'));
      if (cut == null) throw new AppError('cutInvalid');
      const description = formData.get('description')?.toString().trim() || null;
      Object.assign(fields, { amountCents, cutPercent: cut, description });
    }

    const { connection } = await dbConnect();
    let data: EntryData;

    if (id) {
      if (!isValidObjectId(id)) throw new AppError('entryNotFound');
      data = await connection.transaction(async (session) => {
        const entry = await Entry.findOne({ _id: id, ...authQuery }).session(session);
        if (!entry) throw new AppError('entryNotFound');
        const statement = await getEditableStatement(entry.statementId, authQuery, session);
        entry.set(fields);
        await entry.save({ session });
        if (statement) await recalcStatement(statement, session);
        return toEntryData(entry.toObject(), statement?.status ?? 'unbilled');
      });
    } else {
      const entry = await Entry.create({ ...fields, ...authQuery });
      data = toEntryData(entry.toObject(), 'unbilled');
    }

    updateUserData(authQuery.userId, 'entries', 'statements');
    const t = await getActionTranslations('Actions');
    return {
      success: true,
      data,
      message: id ? t('entryUpdated') : t('entryAdded'),
    };
  } catch (error) {
    console.error(error);
    return { success: false, error: await getErrorMessage(error) };
  }
}

/**
 * Delete an entry, removing it from its draft statement if needed
 */
export async function deleteEntry(id: string): Promise<ActionResult> {
  const { authQuery } = await requireAuth();

  try {
    if (!isValidObjectId(id)) throw new AppError('entryNotFound');
    const { connection } = await dbConnect();
    await connection.transaction(async (session) => {
      const entry = await Entry.findOne({ _id: id, ...authQuery }).session(session);
      if (!entry) throw new AppError('entryNotFound');

      const statement = await getEditableStatement(entry.statementId, authQuery, session);
      await entry.deleteOne({ session });
      if (statement) await recalcStatement(statement, session);
    });

    updateUserData(authQuery.userId, 'entries', 'statements');
    const t = await getActionTranslations('Actions');
    return { success: true, message: t('entryDeleted') };
  } catch (error) {
    console.error(error);
    return { success: false, error: await getErrorMessage(error) };
  }
}
