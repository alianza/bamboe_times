import type { EmployerData } from './types';

const NANOID_PATTERN = /^[A-Za-z0-9_-]{21}$/;

export function isNanoid(id: string): boolean {
  return NANOID_PATTERN.test(id);
}

/** Return the persisted employer list, or an empty list for new accounts. */
export function getEmployers(settings: { employers?: EmployerData[] | null } | null | undefined): EmployerData[] {
  return settings?.employers ?? [];
}

/** Records without an employer are included with the first employer. */
export function employerAssignmentFilter(employerId: string | null | undefined, unassignedEmployerId?: string | null) {
  if (!employerId) return {};
  return employerId === unassignedEmployerId
    ? { $or: [{ employerId }, { employerId: null }, { employerId: { $exists: false } }] }
    : { employerId };
}
