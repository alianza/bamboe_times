'use server';

import { isValidObjectId } from 'mongoose';
import dbConnect from '../dbConnect';
import { getErrorMessage, requireAuth, updateUserData, type AuthQuery } from '../serverUtils';
import { calcShiftHours, isDateKey, parseDecimal, parseEuroToCents, parseHours } from '../commonUtils';
import { recalcStatement } from '../statementUtils';
import { toEntryData } from '../data/entries';
import Entry from '@/models/Entry';
import Statement from '@/models/Statement';
import { TIME_REGEX } from '@/models/constants/common';
import { ENTRY_TYPES, ENTRY_TYPES_ENUM, HOURS_MODES } from '@/models/constants/entryTypes';
import { LOCKED_STATUSES } from '@/models/constants/statementStatuses';
import type { ActionResult, ActionState, EntryData, EntryStatus, EntryType } from '../types';

/**
 * Throws if the entry belongs to a statement that has been sent or paid
 * @returns {Promise<EntryStatus>} - The current status of the entry
 */
async function assertEntryEditable(statementId: unknown, authQuery: AuthQuery): Promise<EntryStatus> {
  if (!statementId) return 'unbilled';
  const statement = await Statement.findOne({ _id: statementId, ...authQuery }, { status: 1 }).lean();
  if (!statement) return 'unbilled';
  if ((LOCKED_STATUSES as readonly string[]).includes(statement.status)) {
    throw new Error(
      `This entry is part of a statement that is already ${statement.status}. Revert the statement to draft to edit it.`,
    );
  }
  return statement.status;
}

/**
 * Parse the start time, end time & break of an hours entry and calculate the hours from them
 */
function parseShift(formData: FormData) {
  const startTime = formData.get('startTime')?.toString() ?? '';
  const endTime = formData.get('endTime')?.toString() ?? '';
  if (!TIME_REGEX.test(startTime) || !TIME_REGEX.test(endTime)) {
    throw new Error('Please enter a start and end time, e.g. 09:00 and 13:30');
  }

  const breakInput = formData.get('breakMinutes')?.toString().trim();
  const breakMinutes = breakInput ? Number(breakInput) : 0;
  if (!Number.isInteger(breakMinutes) || breakMinutes < 0) throw new Error('Please enter the break in whole minutes');

  const hours = calcShiftHours(startTime, endTime, breakMinutes);
  if (hours == null) throw new Error('The break is longer than the time worked');
  return { hours, startTime, endTime, breakMinutes: breakMinutes || null };
}

/**
 * Create or update an entry (when an "id" is given) from form data
 */
export async function saveEntry(
  _prevState: ActionState<EntryData>,
  formData: FormData,
): Promise<ActionResult<EntryData>> {
  await dbConnect();
  const { authQuery } = await requireAuth();

  try {
    const id = formData.get('id')?.toString() || null;
    const type = formData.get('type') as EntryType;
    const date = formData.get('date');
    const note = formData.get('note')?.toString().trim() || null;

    if (!ENTRY_TYPES_ENUM.includes(type)) throw new Error('Invalid entry type');
    if (!isDateKey(date)) throw new Error('Invalid date');

    const fields: Record<string, unknown> = { type, date, note };

    if (type === ENTRY_TYPES.hours) {
      const shift =
        formData.get('hoursMode') === HOURS_MODES.times
          ? parseShift(formData)
          : { hours: parseHours(formData.get('hours')), startTime: null, endTime: null, breakMinutes: null };
      if (shift.hours == null || shift.hours <= 0) throw new Error('Please enter the number of hours, e.g. 4 or 3:30');
      const rate = parseEuroToCents(formData.get('hourlyRate'));
      if (rate == null) throw new Error('Please enter a valid hourly rate, e.g. 15,50');
      Object.assign(fields, { ...shift, hourlyRateCents: rate });
    } else {
      const amountCents = parseEuroToCents(formData.get('amount'));
      if (amountCents == null) throw new Error('Please enter a valid amount, e.g. 45 or 45,50');
      const cut = parseDecimal(formData.get('cutPercent'));
      if (cut == null) throw new Error('Please enter a valid cut percentage, e.g. 50');
      const description = formData.get('description')?.toString().trim() || null;
      Object.assign(fields, { amountCents, cutPercent: cut, description });
    }

    let entry;
    let status: EntryStatus = 'unbilled';

    if (id) {
      if (!isValidObjectId(id)) throw new Error('Entry not found');
      entry = await Entry.findOne({ _id: id, ...authQuery });
      if (!entry) throw new Error('Entry not found');
      status = await assertEntryEditable(entry.statementId, authQuery);
      entry.set(fields);
      await entry.save();
      if (entry.statementId) await recalcStatement(entry.statementId.toString(), authQuery);
    } else {
      entry = await Entry.create({ ...fields, ...authQuery });
    }

    updateUserData(authQuery.userId, 'entries', 'statements');
    return {
      success: true,
      data: toEntryData(entry.toObject(), status),
      message: id ? 'Entry updated' : 'Entry added',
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
  await dbConnect();
  const { authQuery } = await requireAuth();

  try {
    if (!isValidObjectId(id)) throw new Error('Entry not found');
    const entry = await Entry.findOne({ _id: id, ...authQuery });
    if (!entry) throw new Error('Entry not found');

    await assertEntryEditable(entry.statementId, authQuery);
    await entry.deleteOne();
    if (entry.statementId) await recalcStatement(entry.statementId.toString(), authQuery);

    updateUserData(authQuery.userId, 'entries', 'statements');
    return { success: true, message: 'Entry deleted' };
  } catch (error) {
    console.error(error);
    return { success: false, error: getErrorMessage(error) };
  }
}
