import 'server-only';
import { isValidObjectId, type Types } from 'mongoose';
import dbConnect from '../dbConnect';
import { cacheLife, cacheTag } from 'next/cache';
import { type AuthQuery, getCurrentUser, USER_DATA_TAGS } from '../serverUtils';
import Entry, { type IEntry } from '@/models/Entry';
import Statement from '@/models/Statement';
import { employerAssignmentFilter } from '../employers';
import type { DateKey, EntryData, EntryStatus } from '../types';

type LeanEntry = IEntry & { _id: Types.ObjectId };
// Entries saved before drafts were introduced have no isDraft field and are already logged.
export const unbilledEntryFilter = { statementId: null, isDraft: { $ne: true } };

/**
 * Convert a lean entry document to a plain, serializable object
 */
export function toEntryData(entry: LeanEntry, status: Exclude<EntryStatus, 'planned'>): EntryData {
  return {
    id: entry._id.toString(),
    employerId: entry.employerId ?? null,
    date: entry.date,
    type: entry.type,
    hours: entry.hours ?? null,
    hourlyRateCents: entry.hourlyRateCents ?? null,
    startTime: entry.startTime ?? null,
    endTime: entry.endTime ?? null,
    breakMinutes: entry.breakMinutes ?? null,
    description: entry.description ?? null,
    amountCents: entry.amountCents ?? null,
    cutPercent: entry.cutPercent ?? null,
    note: entry.note ?? null,
    statementId: entry.statementId?.toString() ?? null,
    status: entry.isDraft ? 'planned' : status,
  };
}

/**
 * Attach the status of the statement each entry belongs to
 */
async function withStatus(entries: LeanEntry[], authQuery: AuthQuery): Promise<EntryData[]> {
  const statementIds = [...new Set(entries.map(({ statementId }) => statementId?.toString()).filter(Boolean))];
  const statements = statementIds.length
    ? await Statement.find({ _id: { $in: statementIds }, ...authQuery }, { status: 1 }).lean()
    : [];
  const statusById = new Map(statements.map(({ _id, status }) => [_id.toString(), status]));

  return entries.map((entry) => toEntryData(entry, statusById.get(entry.statementId?.toString() ?? '') ?? 'unbilled'));
}

/**
 * Tag cached entries with the entries and the statements of the user, since an entry's status comes from its statement
 */
function tagEntries(userId: string) {
  cacheTag(USER_DATA_TAGS.entries(userId), USER_DATA_TAGS.statements(userId));
  cacheLife('hours');
}

async function getEntriesOfUserInRange(
  userId: string,
  from: DateKey,
  to: DateKey,
  unbilledOnly: boolean,
  employerId?: string | null,
  unassignedEmployerId?: string | null,
) {
  'use cache';
  tagEntries(userId);
  await dbConnect();
  const entries = await Entry.find({
    userId,
    date: { $gte: from, $lte: to },
    ...(unbilledOnly && unbilledEntryFilter),
    ...employerAssignmentFilter(employerId, unassignedEmployerId),
  })
    .sort({ date: 1, createdAt: 1 })
    .lean<LeanEntry[]>();
  return withStatus(entries, { userId });
}

/**
 * Get the entries of the current user between two dates (inclusive)
 * @param from {DateKey}
 * @param to {DateKey}
 * @param unbilledOnly {boolean} - Only return logged entries that are not part of a statement yet
 */
export async function getEntriesInRange(
  from: DateKey,
  to: DateKey,
  {
    unbilledOnly = false,
    employerId,
    unassignedEmployerId,
  }: { unbilledOnly?: boolean; employerId?: string | null; unassignedEmployerId?: string | null } = {},
) {
  const user = await getCurrentUser();
  return getEntriesOfUserInRange(user.id, from, to, unbilledOnly, employerId, unassignedEmployerId);
}

async function getStatementEntriesOfUser(userId: string, statementId: string) {
  'use cache';
  tagEntries(userId);
  await dbConnect();
  const entries = await Entry.find({ userId, statementId }).sort({ date: 1, createdAt: 1 }).lean<LeanEntry[]>();
  return withStatus(entries, { userId });
}

/**
 * Get the entries that belong to a statement
 */
export async function getStatementEntries(statementId: string) {
  if (!isValidObjectId(statementId)) return [];
  const user = await getCurrentUser();
  return getStatementEntriesOfUser(user.id, statementId);
}

async function getOldestUnbilledDateOfUser(
  userId: string,
  employerId?: string | null,
  unassignedEmployerId?: string | null,
): Promise<DateKey | null> {
  'use cache';
  tagEntries(userId);
  await dbConnect();
  const entry = await Entry.findOne(
    { userId, ...unbilledEntryFilter, ...employerAssignmentFilter(employerId, unassignedEmployerId) },
    { date: 1 },
  )
    .sort({ date: 1 })
    .lean<Pick<IEntry, 'date'>>();
  return entry?.date ?? null;
}

/**
 * Get the date of the oldest logged entry of the current user that is not part of any statement yet
 */
export async function getOldestUnbilledDate(
  employerId?: string | null,
  unassignedEmployerId?: string | null,
): Promise<DateKey | null> {
  const user = await getCurrentUser();
  return getOldestUnbilledDateOfUser(user.id, employerId, unassignedEmployerId);
}

async function countUnbilledEntriesOfUser(
  userId: string,
  from: DateKey,
  to: DateKey,
  employerId?: string | null,
  unassignedEmployerId?: string | null,
) {
  'use cache';
  tagEntries(userId);
  await dbConnect();
  return Entry.countDocuments({
    userId,
    date: { $gte: from, $lte: to },
    ...unbilledEntryFilter,
    ...employerAssignmentFilter(employerId, unassignedEmployerId),
  });
}

/**
 * Count the logged entries in a period that are not part of any statement yet
 */
export async function countUnbilledEntries(
  from: DateKey,
  to: DateKey,
  employerId?: string | null,
  unassignedEmployerId?: string | null,
) {
  const user = await getCurrentUser();
  return countUnbilledEntriesOfUser(user.id, from, to, employerId, unassignedEmployerId);
}
