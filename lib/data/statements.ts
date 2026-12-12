import 'server-only';
import { isValidObjectId, type Types } from 'mongoose';
import dbConnect from '../dbConnect';
import { cacheLife, cacheTag } from 'next/cache';
import { getCurrentUser, USER_DATA_TAGS } from '../serverUtils';
import { employerAssignmentFilter } from '../employers';
import Statement, { type IStatement } from '@/models/Statement';
import { STATEMENT_STATUSES_ENUM } from '@/models/constants/statementStatuses';
import type { StatementData, StatementStatus } from '../types';

type LeanStatement = IStatement & { _id: Types.ObjectId };

/**
 * Convert a lean statement document to a plain, serializable object
 */
export function toStatementData(statement: LeanStatement): StatementData {
  const { totalHours, hoursPayCents, treatmentCount, treatmentGrossCents, treatmentEarningsCents, totalCents } =
    statement.totals;

  return {
    id: statement._id.toString(),
    employerId: statement.employerId ?? null,
    periodStart: statement.periodStart,
    periodEnd: statement.periodEnd,
    totals: { totalHours, hoursPayCents, treatmentCount, treatmentGrossCents, treatmentEarningsCents, totalCents },
    status: statement.status,
    sentAt: statement.sentAt?.toISOString() ?? null,
    paidAt: statement.paidAt?.toISOString() ?? null,
    note: statement.note ?? null,
    createdAt: statement.createdAt.toISOString(),
  };
}

export const isStatementStatus = (status: unknown): status is StatementStatus =>
  STATEMENT_STATUSES_ENUM.includes(status as StatementStatus);

function tagStatements(userId: string) {
  cacheTag(USER_DATA_TAGS.statements(userId));
  cacheLife('hours');
}

async function getStatementsOfUser(
  userId: string,
  status?: StatementStatus,
  employerId?: string,
  unassignedEmployerId?: string,
) {
  'use cache';
  tagStatements(userId);
  await dbConnect();
  const statements = await Statement.find({
    userId,
    ...(status && { status }),
    ...employerAssignmentFilter(employerId, unassignedEmployerId),
  })
    .sort({ periodStart: -1, createdAt: -1 })
    .lean<LeanStatement[]>();
  return statements.map(toStatementData);
}

/**
 * Get the statements of the current user, newest period first
 * @param status {StatementStatus} - Optionally filter by status
 */
export async function getStatements(status?: StatementStatus, employerId?: string, unassignedEmployerId?: string) {
  const user = await getCurrentUser();
  return getStatementsOfUser(user.id, status, employerId, unassignedEmployerId);
}

async function getStatementOfUser(userId: string, id: string) {
  'use cache';
  tagStatements(userId);
  await dbConnect();
  const statement = await Statement.findOne({ _id: id, userId }).lean<LeanStatement>();
  return statement ? toStatementData(statement) : null;
}

/**
 * Get a single statement of the current user
 */
export async function getStatement(id: string) {
  if (!isValidObjectId(id)) return null;
  const user = await getCurrentUser();
  return getStatementOfUser(user.id, id);
}

async function countStatementsOfUserByStatus(userId: string, employerId?: string, unassignedEmployerId?: string) {
  'use cache';
  tagStatements(userId);
  await dbConnect();
  const counts = await Statement.aggregate<{ _id: StatementStatus; count: number; totalCents: number }>([
    { $match: { userId, ...employerAssignmentFilter(employerId, unassignedEmployerId) } },
    { $group: { _id: '$status', count: { $sum: 1 }, totalCents: { $sum: '$totals.totalCents' } } },
  ]);

  return Object.fromEntries(
    STATEMENT_STATUSES_ENUM.map((status) => {
      const { count = 0, totalCents = 0 } = counts.find(({ _id }) => _id === status) ?? {};
      return [status, { count, totalCents }];
    }),
  ) as Record<StatementStatus, { count: number; totalCents: number }>;
}

/**
 * Count the statements of the current user per status
 */
export async function countStatementsByStatus(employerId?: string, unassignedEmployerId?: string) {
  const user = await getCurrentUser();
  return countStatementsOfUserByStatus(user.id, employerId, unassignedEmployerId);
}
