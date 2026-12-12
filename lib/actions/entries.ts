'use server';

import { type ClientSession, isValidObjectId, type Types } from 'mongoose';
import dbConnect from '../dbConnect';
import {
  AppError,
  type AuthQuery,
  getActionTranslations,
  getErrorMessage,
  requireAuth,
  updateUserData
} from '../serverUtils';
import {
  calcShiftHours,
  isDateKey,
  parseDecimal,
  parseEuroToCents,
  parseHours,
  toDateKey,
  toDateKeyInTimeZone
} from '../commonUtils';
import { recalcStatement } from '../statementUtils';
import { toEntryData } from '../data/entries';
import Entry from '@/models/Entry';
import Settings from '@/models/Settings';
import Statement from '@/models/Statement';
import { TIME_REGEX } from '@/models/constants/common';
import { ENTRY_TYPES, ENTRY_TYPES_ENUM, HOURS_MODES } from '@/models/constants/entryTypes';
import { STATEMENT_STATUSES } from '@/models/constants/statementStatuses';
import { getEmployers } from '../employers';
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
function parseShift(formData: FormData, isDraft: boolean) {
  const startTime = formData.get('startTime')?.toString() ?? '';
  const endTime = formData.get('endTime')?.toString() || null;
  if (!TIME_REGEX.test(startTime)) throw new AppError('shiftTimesInvalid');
  if (endTime === null ? !isDraft : !TIME_REGEX.test(endTime)) throw new AppError('shiftTimesInvalid');

  const breakInput = formData.get('breakMinutes')?.toString().trim();
  const breakMinutes = breakInput ? Number(breakInput) : 0;
  if (!Number.isInteger(breakMinutes) || breakMinutes < 0) throw new AppError('breakInvalid');

  const hours = endTime === null ? null : calcShiftHours(startTime, endTime, breakMinutes);
  if (endTime !== null && hours == null) throw new AppError('breakTooLong');
  return { hours, startTime, endTime, breakMinutes: breakMinutes || null };
}

function parseEntryFields(formData: FormData, type: EntryType, isDraft: boolean) {
  if (type === ENTRY_TYPES.hours) {
    const hourlyRateCents = parseEuroToCents(formData.get('hourlyRate'));
    if (hourlyRateCents == null) throw new AppError('hourlyRateInvalid');
    if (formData.get('hoursMode') === HOURS_MODES.times) {
      return { ...parseShift(formData, isDraft), hourlyRateCents };
    }

    const hours = parseHours(formData.get('hours'));
    if (hours == null || hours <= 0) throw new AppError('hoursInvalid');
    return { hours, startTime: null, endTime: null, breakMinutes: null, hourlyRateCents };
  }

  const amountCents = parseEuroToCents(formData.get('amount'));
  if (amountCents == null) throw new AppError('amountInvalid');
  const cutPercent = parseDecimal(formData.get('cutPercent'));
  if (cutPercent == null) throw new AppError('cutInvalid');
  const description = formData.get('description')?.toString().trim() || null;
  return { amountCents, cutPercent, description };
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

    const timeZone = formData.get('timeZone');
    if (timeZone !== null && (typeof timeZone !== 'string' || !timeZone)) throw new Error('Invalid time zone');
    const now = new Date();
    const today = timeZone === null ? toDateKey(now) : toDateKeyInTimeZone(now, timeZone);
    const isFuture = date > today;
    const confirmDraft = id !== null && formData.get('confirmDraft') === 'on';
    if (confirmDraft && isFuture) throw new AppError('draftConfirmFuture');
    const getFields = (isDraft: boolean) => ({
      type,
      date,
      note,
      isDraft,
      ...parseEntryFields(formData, type, isDraft),
    });
    let data: EntryData;

    if (id) {
      if (!isValidObjectId(id)) throw new AppError('entryNotFound');
      const { connection } = await dbConnect();
      data = await connection.transaction(async (session) => {
        const entry = await Entry.findOne({ _id: id, ...authQuery }).session(session);
        if (!entry) throw new AppError('entryNotFound');
        const statement = await getEditableStatement(entry.statementId, authQuery, session);
        // Existing logged entries stay logged when their date is unchanged.
        const isDraft = entry.isDraft ? !confirmDraft : date !== entry.date && isFuture;
        entry.set(getFields(isDraft));
        await entry.save({ session });
        if (statement) await recalcStatement(statement, session);
        return toEntryData(entry.toObject(), statement?.status ?? 'unbilled');
      });
    } else {
      const fields = getFields(isFuture);
      const { connection } = await dbConnect();
      data = await connection.transaction(async (session) => {
        const settings = await Settings.findOne(authQuery).session(session).lean();
        const employers = getEmployers(settings);
        const requestedEmployerId = formData.get('employerId')?.toString() || null;
        const employerId = requestedEmployerId ?? employers[0]?.id ?? null;
        if (employerId && !employers.some(({ id }) => id === employerId)) throw new AppError('employerInvalid');

        if (settings) {
          // Bumping Mongoose's version key serializes this insert with employer removal.
          const { matchedCount } = await Settings.updateOne(
            authQuery,
            { $inc: { __v: 1 } },
            { session, timestamps: false },
          );
          if (matchedCount !== 1) throw new AppError('employerInvalid');
        }

        const [entry] = await Entry.create([{ ...fields, employerId, ...authQuery }], { session });
        return toEntryData(entry.toObject(), 'unbilled');
      });
    }

    updateUserData(authQuery.userId, 'entries', 'statements');
    const t = await getActionTranslations('Actions');
    return {
      success: true,
      data,
      message:
        data.status === 'planned'
          ? t('entryDraftSaved')
          : confirmDraft
            ? t('entryConfirmed')
            : id
              ? t('entryUpdated')
              : t('entryAdded'),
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
