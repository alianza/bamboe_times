'use server';

import { isValidObjectId, type ClientSession, type Types } from 'mongoose';
import dbConnect from '../dbConnect';
import { getErrorMessage, requireAuth, updateUserData, type AuthQuery } from '../serverUtils';
import {
  calcShiftHours,
  isDateKey,
  parseDecimal,
  parseEuroToCents,
  parseHours,
  toDateKey,
  toDateKeyInTimeZone,
} from '../commonUtils';
import { recalcStatement } from '../statementUtils';
import { getShiftStart } from '../reminderUtils';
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
    throw new Error(
      `This entry is part of a statement that is already ${statement.status}. Revert the statement to draft to edit it.`,
    );
  }
  return statement;
}

/**
 * Parse the start time, end time & break of an hours entry and calculate the hours from them
 */
function parseShift(formData: FormData, isDraft: boolean) {
  const startTime = formData.get('startTime')?.toString() ?? '';
  const endTime = formData.get('endTime')?.toString() || null;
  if (!TIME_REGEX.test(startTime)) throw new Error('Please enter a valid start time, e.g. 09:00');
  if (endTime === null ? !isDraft : !TIME_REGEX.test(endTime)) {
    throw new Error('Please enter a valid end time, e.g. 13:30');
  }

  const breakInput = formData.get('breakMinutes')?.toString().trim();
  const breakMinutes = breakInput ? Number(breakInput) : 0;
  if (!Number.isInteger(breakMinutes) || breakMinutes < 0) throw new Error('Please enter the break in whole minutes');

  const hours = endTime === null ? null : calcShiftHours(startTime, endTime, breakMinutes);
  if (endTime !== null && hours == null) throw new Error('The break is longer than the time worked');
  return { hours, startTime, endTime, breakMinutes: breakMinutes || null };
}

function parseEntryFields(formData: FormData, type: EntryType, isDraft: boolean) {
  if (type === ENTRY_TYPES.hours) {
    const hourlyRateCents = parseEuroToCents(formData.get('hourlyRate'));
    if (hourlyRateCents == null) throw new Error('Please enter a valid hourly rate, e.g. 15,50');
    if (formData.get('hoursMode') === HOURS_MODES.times) {
      return { ...parseShift(formData, isDraft), hourlyRateCents };
    }

    const hours = parseHours(formData.get('hours'));
    if (hours == null || hours <= 0) throw new Error('Please enter a duration, e.g. 6 hours and 30 minutes or 6:30');
    return { hours, startTime: null, endTime: null, breakMinutes: null, hourlyRateCents };
  }

  const amountCents = parseEuroToCents(formData.get('amount'));
  if (amountCents == null) throw new Error('Please enter a valid amount, e.g. 45 or 45,50');
  const cutPercent = parseDecimal(formData.get('cutPercent'));
  if (cutPercent == null) throw new Error('Please enter a valid cut percentage, e.g. 50');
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

    if (!ENTRY_TYPES_ENUM.includes(type)) throw new Error('Invalid entry type');
    if (!isDateKey(date)) throw new Error('Invalid date');

    const timeZone = formData.get('timeZone');
    if (timeZone !== null && (typeof timeZone !== 'string' || !timeZone)) throw new Error('Invalid time zone');
    const now = new Date();
    const formTimeZone = timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
    const today = timeZone === null ? toDateKey(now) : toDateKeyInTimeZone(now, formTimeZone);
    const isFuture = date > today;
    const confirmDraft = id !== null && formData.get('confirmDraft') === 'on';
    if (confirmDraft && isFuture) throw new Error('You can confirm a draft on its scheduled day or later');

    const getFields = (isDraft: boolean, existingTimeZone?: string | null) => {
      const fields = parseEntryFields(formData, type, isDraft);
      const shiftTimeZone = isDraft && fields.startTime ? (existingTimeZone ?? formTimeZone) : null;
      return {
        ...fields,
        type,
        date,
        note,
        isDraft,
        shiftTimeZone,
        shiftStartsAt: shiftTimeZone && fields.startTime ? getShiftStart(date, fields.startTime, shiftTimeZone) : null,
      };
    };
    let data: EntryData;

    if (id) {
      if (!isValidObjectId(id)) throw new Error('Entry not found');
      const { connection } = await dbConnect();
      data = await connection.transaction(async (session) => {
        const entry = await Entry.findOne({ _id: id, ...authQuery }).session(session);
        if (!entry) throw new Error('Entry not found');
        const statement = await getEditableStatement(entry.statementId, authQuery, session);
        // Existing logged entries stay logged when their date is unchanged.
        const isDraft = entry.isDraft ? !confirmDraft : date !== entry.date && isFuture;
        entry.set(getFields(isDraft, entry.shiftTimeZone));
        await entry.save({ session });
        if (statement) await recalcStatement(statement, session);
        return toEntryData(entry.toObject(), statement?.status ?? 'unbilled');
      });
    } else {
      const fields = getFields(isFuture);
      await dbConnect();
      const entry = await Entry.create({ ...fields, ...authQuery });
      data = toEntryData(entry.toObject(), 'unbilled');
    }

    updateUserData(authQuery.userId, 'entries', 'statements');
    const savedMessage = id ? 'Entry updated' : 'Entry added';
    return {
      success: true,
      data,
      message: data.status === 'planned' ? 'Draft saved' : confirmDraft ? 'Entry confirmed' : savedMessage,
    };
  } catch (error) {
    console.error(error);
    return { success: false, error: getErrorMessage(error) };
  }
}

/**
 * Delete an entry, removing it from its draft statement if needed
 */
export async function deleteEntry(id: string): Promise<ActionResult> {
  const { authQuery } = await requireAuth();

  try {
    if (!isValidObjectId(id)) throw new Error('Entry not found');
    const { connection } = await dbConnect();
    await connection.transaction(async (session) => {
      const entry = await Entry.findOne({ _id: id, ...authQuery }).session(session);
      if (!entry) throw new Error('Entry not found');

      const statement = await getEditableStatement(entry.statementId, authQuery, session);
      await entry.deleteOne({ session });
      if (statement) await recalcStatement(statement, session);
    });

    updateUserData(authQuery.userId, 'entries', 'statements');
    return { success: true, message: 'Entry deleted' };
  } catch (error) {
    console.error(error);
    return { success: false, error: getErrorMessage(error) };
  }
}
