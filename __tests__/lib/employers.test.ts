import { employerAssignmentFilter, getEmployers, isNanoid } from '@/lib/employers';

test('validates Nano IDs', () => {
  expect(isNanoid('V1StGXR8_Z5jdHi6B-myT')).toBe(true);
  expect(isNanoid('not a valid id')).toBe(false);
});

test('returns the saved employer records', () => {
  expect(getEmployers({ employers: [{ id: 'salon-a', name: 'Salon A', phone: '' }] })).toEqual([
    { id: 'salon-a', name: 'Salon A', phone: '' },
  ]);
});

test('returns no employers for a new account', () => {
  expect(getEmployers(null)).toEqual([]);
});

test('includes unassigned records with the first employer', () => {
  expect(employerAssignmentFilter('employer-a', 'employer-a')).toEqual({
    $or: [{ employerId: 'employer-a' }, { employerId: null }, { employerId: { $exists: false } }],
  });
  expect(employerAssignmentFilter('salon-a', 'employer-a')).toEqual({ employerId: 'salon-a' });
  expect(employerAssignmentFilter(null)).toEqual({});
});
