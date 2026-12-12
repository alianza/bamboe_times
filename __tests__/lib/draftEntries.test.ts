import { Types } from 'mongoose';
import { saveEntry } from '@/lib/actions/entries';
import { createStatement, syncStatement } from '@/lib/actions/statements';
import { countUnbilledEntries, getEntriesInRange, getOldestUnbilledDate } from '@/lib/data/entries';
import Statement from '@/models/Statement';

jest.mock('next/cache', () => ({ cacheTag: jest.fn(), cacheLife: jest.fn() }));
jest.mock('next/navigation', () => ({ redirect: jest.fn() }));
jest.mock('@/lib/dbConnect', () => ({
  __esModule: true,
  default: async () => ({ connection: { transaction: (callback: (session: object) => unknown) => callback({}) } }),
}));
jest.mock('@/lib/serverUtils', () => ({
  AppError: class AppError extends Error {
    constructor(key: string) {
      super(key);
    }
  },
  requireAuth: async () => ({ authQuery: { userId: 'owner' } }),
  getActionLocale: async () => 'en',
  getCurrentUser: async () => ({ id: 'owner' }),
  getErrorMessage: async (error: Error) =>
    ({
      shiftTimesInvalid: 'Please enter a start and end time, e.g. 09:00 and 13:30',
      draftConfirmFuture: 'You can confirm a draft on its scheduled day or later',
    })[error.message] ?? error.message,
  getActionTranslations: async () => (key: string) =>
    ({
      entryAdded: 'Entry added',
      entryUpdated: 'Entry updated',
      entryDraftSaved: 'Draft saved',
      entryConfirmed: 'Entry confirmed',
    })[key],
  updateUserData: jest.fn(),
  USER_DATA_TAGS: { entries: jest.fn(), statements: jest.fn() },
}));
jest.mock('@/lib/statementUtils', () => ({ recalcStatement: jest.fn() }));
jest.mock('@/models/Entry', () => ({
  __esModule: true,
  default: { create: jest.fn(), find: jest.fn(), findOne: jest.fn(), countDocuments: jest.fn(), updateMany: jest.fn() },
}));
jest.mock('@/models/Settings', () => ({
  __esModule: true,
  default: { findOne: jest.fn(), updateOne: jest.fn() },
}));

const mockEntry = jest.requireMock<{
  default: Record<'create' | 'find' | 'findOne' | 'countDocuments' | 'updateMany', jest.Mock>;
}>('@/models/Entry').default;
const mockSettings = jest.requireMock<{
  default: { findOne: jest.Mock; updateOne: jest.Mock };
}>('@/models/Settings').default;
const from = '2026-12-01';
const to = '2026-12-31';
const today = '2026-12-09';
const tomorrow = '2026-12-10';

function shiftForm(date: string) {
  const form = new FormData();
  form.set('date', date);
  form.set('type', 'hours');
  form.set('hoursMode', 'times');
  form.set('startTime', '09:00');
  form.set('endTime', '13:00');
  form.set('hourlyRate', '15');
  form.set('timeZone', 'Europe/Amsterdam');
  return form;
}

function settingsQuery(settings: unknown) {
  const query = { session: jest.fn(), lean: async () => settings };
  query.session.mockReturnValue(query);
  return query;
}

function savedDraft(date: string) {
  const fields = { _id: new Types.ObjectId(), isDraft: true, date, statementId: null };
  const entry = {
    ...fields,
    set: jest.fn((changes) => Object.assign(fields, changes)),
    save: jest.fn(),
    toObject: () => fields,
  };
  mockEntry.findOne.mockReturnValue({ session: async () => entry });
  return entry;
}

beforeEach(() => {
  jest.resetAllMocks();
  mockSettings.findOne.mockReturnValue(settingsQuery(null));
  mockSettings.updateOne.mockResolvedValue({ matchedCount: 1 });
  jest.useFakeTimers({ now: new Date('2026-12-08T23:30:00Z') });
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

test.each([
  [tomorrow, true, 'planned'],
  [today, false, 'unbilled'],
  ['2026-12-08', false, 'unbilled'],
])('saves a new entry for %s using the calendar day in the submitted time zone', async (date, isDraft, status) => {
  mockEntry.create.mockImplementation(async ([fields]) => [
    { toObject: () => ({ ...fields, _id: new Types.ObjectId() }) },
  ]);
  const result = await saveEntry(null, shiftForm(date));

  expect(result).toMatchObject({ success: true, data: { date, status } });
  expect(mockEntry.create).toHaveBeenCalledWith([expect.objectContaining({ date, isDraft, userId: 'owner' })], {
    session: expect.anything(),
  });
});

test('saves a written duration as numeric hours without changing the hourly rate', async () => {
  mockEntry.create.mockImplementation(async ([fields]) => [
    { toObject: () => ({ ...fields, _id: new Types.ObjectId() }) },
  ]);
  const form = shiftForm(today);
  form.set('hoursMode', 'duration');
  form.set('hours', '6 hours and 30 minutes');

  expect(await saveEntry(null, form)).toMatchObject({
    success: true,
    data: { status: 'unbilled', hours: 6.5, hourlyRateCents: 1500 },
  });
});

test('a future shift can be saved as a draft with no end time or calculated hours', async () => {
  const { default: Entry } = jest.requireActual<typeof import('@/models/Entry')>('@/models/Entry');
  mockEntry.create.mockImplementation(async ([fields]) => {
    const entry = new Entry(fields);
    await entry.validate();
    return [entry];
  });
  const form = shiftForm(tomorrow);
  form.set('endTime', '');
  form.set('breakMinutes', '30');

  expect(await saveEntry(null, form)).toMatchObject({
    success: true,
    data: { status: 'planned', startTime: '09:00', endTime: null, hours: null, breakMinutes: 30 },
  });
});

test('clearing the end time on a draft keeps it a draft even on the scheduled day', async () => {
  const draft = savedDraft(today);
  const form = shiftForm(today);
  form.set('id', draft._id.toString());
  form.delete('endTime');

  expect(await saveEntry(null, form)).toMatchObject({
    success: true,
    data: { status: 'planned', startTime: '09:00', endTime: null, hours: null },
  });
  expect(draft.set).toHaveBeenCalledWith(expect.objectContaining({ isDraft: true, endTime: null, hours: null }));
});

test('a shift entered as worked or confirmed from a draft requires an end time', async () => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  const form = shiftForm(today);
  form.delete('endTime');
  const missingEnd = { success: false, error: expect.stringContaining('end time') };

  expect(await saveEntry(null, form)).toMatchObject(missingEnd);
  expect(mockEntry.create).not.toHaveBeenCalled();

  const draft = savedDraft(today);
  form.set('id', draft._id.toString());
  form.set('confirmDraft', 'on');
  expect(await saveEntry(null, form)).toMatchObject(missingEnd);
  expect(draft.save).not.toHaveBeenCalled();
});

test('a draft with an end time must still use a valid time', async () => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  const form = shiftForm(tomorrow);
  form.set('endTime', 'unknown');

  expect(await saveEntry(null, form)).toMatchObject({ success: false, error: expect.stringContaining('end time') });
  expect(mockEntry.create).not.toHaveBeenCalled();
});

test.each([today, '2026-12-08'])(
  'confirms a draft for %s and saves the actual shift times in one update',
  async (date) => {
    const draft = savedDraft(date);
    const form = shiftForm(date);
    form.set('id', draft._id.toString());
    form.set('endTime', '14:30');
    form.set('breakMinutes', '30');
    form.set('confirmDraft', 'on');

    expect(await saveEntry(null, form)).toMatchObject({
      success: true,
      data: { status: 'unbilled', date, hours: 5, endTime: '14:30', breakMinutes: 30, statementId: null },
    });
    expect(mockEntry.findOne).toHaveBeenCalledWith({ _id: draft._id.toString(), userId: 'owner' });
    expect(draft.set).toHaveBeenCalledWith(expect.objectContaining({ isDraft: false }));
    expect(draft.save).toHaveBeenCalledTimes(1);
  },
);

test('rejects confirmation before the scheduled day', async () => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  const draft = savedDraft(tomorrow);
  const form = shiftForm(tomorrow);
  form.set('id', draft._id.toString());
  form.set('confirmDraft', 'on');

  expect(await saveEntry(null, form)).toMatchObject({
    success: false,
    error: expect.stringContaining('scheduled day'),
  });
  expect(draft.save).not.toHaveBeenCalled();
});

test('the calendar shows planned entries separately from older entries without a draft flag', async () => {
  mockEntry.find.mockReturnValue({
    sort: () => ({
      lean: async () => [
        { _id: new Types.ObjectId(), date: today, type: 'hours' },
        { _id: new Types.ObjectId(), date: tomorrow, type: 'hours', isDraft: true },
      ],
    }),
  });

  const entries = await getEntriesInRange(from, to);
  expect(entries.map(({ status }) => status)).toEqual(['unbilled', 'planned']);
  expect(mockEntry.find).toHaveBeenCalledWith({ userId: 'owner', date: { $gte: from, $lte: to } });
});

test('calendar entry queries can be scoped to one employer', async () => {
  mockEntry.find.mockReturnValue({ sort: () => ({ lean: async () => [] }) });

  await getEntriesInRange(from, to, { employerId: 'salon-a' });

  expect(mockEntry.find).toHaveBeenCalledWith({
    userId: 'owner',
    date: { $gte: from, $lte: to },
    employerId: 'salon-a',
  });
});

test('calendar includes old unassigned entries with the first employer', async () => {
  mockEntry.find.mockReturnValue({ sort: () => ({ lean: async () => [] }) });

  await getEntriesInRange(from, to, { employerId: 'settings-id', unassignedEmployerId: 'settings-id' });

  expect(mockEntry.find).toHaveBeenCalledWith({
    userId: 'owner',
    date: { $gte: from, $lte: to },
    $or: [{ employerId: 'settings-id' }, { employerId: null }, { employerId: { $exists: false } }],
  });
});

test('new entries are assigned to a valid selected employer', async () => {
  mockSettings.findOne.mockReturnValue(settingsQuery({ employers: [{ id: 'salon-a', name: 'Salon A', phone: '' }] }));
  mockEntry.create.mockImplementation(async ([fields]) => [
    { toObject: () => ({ ...fields, _id: new Types.ObjectId() }) },
  ]);
  const form = shiftForm(today);
  form.set('employerId', 'salon-a');

  expect(await saveEntry(null, form)).toMatchObject({ success: true, data: { employerId: 'salon-a' } });
  expect(mockEntry.create).toHaveBeenCalledWith([expect.objectContaining({ employerId: 'salon-a' })], {
    session: expect.anything(),
  });
  expect(mockSettings.updateOne).toHaveBeenCalledWith(
    { userId: 'owner' },
    { $inc: { __v: 1 } },
    { session: expect.anything(), timestamps: false },
  );
  const lockSession = mockSettings.updateOne.mock.calls[0][2].session;
  expect(mockEntry.create.mock.calls[0][1].session).toBe(lockSession);
  expect(mockSettings.updateOne.mock.invocationCallOrder[0]).toBeLessThan(mockEntry.create.mock.invocationCallOrder[0]);
});

test('new entries default to the first employer when no selection is submitted', async () => {
  mockSettings.findOne.mockReturnValue(settingsQuery({ employers: [{ id: 'salon-a', name: 'Salon A', phone: '' }] }));
  mockEntry.create.mockImplementation(async ([fields]) => [
    { toObject: () => ({ ...fields, _id: new Types.ObjectId() }) },
  ]);

  expect(await saveEntry(null, shiftForm(today))).toMatchObject({
    success: true,
    data: { employerId: 'salon-a' },
  });
});

test('report preview, suggested date, creation, and draft report sync exclude planned entries', async () => {
  const filter = { userId: 'owner', statementId: null, isDraft: { $ne: true } };
  const rangeFilter = { ...filter, date: { $gte: from, $lte: to } };
  mockEntry.find.mockReturnValue({ sort: () => ({ lean: async () => [] }) });
  mockEntry.findOne.mockReturnValue({ sort: () => ({ lean: async () => null }) });
  mockEntry.updateMany.mockResolvedValue({ modifiedCount: 1 });
  const form = new FormData();
  form.set('from', from);
  form.set('to', to);

  await getEntriesInRange(from, to, { unbilledOnly: true });
  await getOldestUnbilledDate();
  await countUnbilledEntries(from, to);
  await createStatement(null, form);

  expect(mockEntry.find).toHaveBeenCalledWith(rangeFilter);
  expect(mockEntry.findOne).toHaveBeenCalledWith(filter, { date: 1 });
  expect(mockEntry.countDocuments).toHaveBeenCalledWith(rangeFilter);
  expect(mockEntry.updateMany).toHaveBeenCalledWith(
    rangeFilter,
    { statementId: expect.any(Types.ObjectId) },
    expect.any(Object),
  );

  const report = new Statement({ userId: 'owner', periodStart: from, periodEnd: to });
  const query = Statement.findOne();
  jest.spyOn(query, 'exec').mockResolvedValue(report);
  jest.spyOn(Statement, 'findOne').mockReturnValue(query);
  expect(await syncStatement(report._id.toString())).toMatchObject({ success: true });
  expect(mockEntry.updateMany).toHaveBeenLastCalledWith(rangeFilter, { statementId: report._id }, expect.any(Object));
});

test('creating a report only attaches entries assigned to its selected employer', async () => {
  mockSettings.findOne.mockReturnValue(
    settingsQuery({
      employers: [
        { id: 'salon-a', name: 'Salon A', phone: '' },
        { id: 'salon-b', name: 'Salon B', phone: '' },
      ],
    }),
  );
  mockEntry.updateMany.mockResolvedValue({ modifiedCount: 1 });
  const form = new FormData();
  form.set('from', from);
  form.set('to', to);
  form.set('employerId', 'salon-b');

  await createStatement(null, form);

  expect(mockEntry.updateMany).toHaveBeenCalledWith(
    {
      userId: 'owner',
      date: { $gte: from, $lte: to },
      statementId: null,
      isDraft: { $ne: true },
      employerId: 'salon-b',
    },
    { statementId: expect.any(Types.ObjectId) },
    expect.any(Object),
  );
});
