import { MongoServerError } from 'mongodb';
import { Types } from 'mongoose';
import webPush from 'web-push';
import { POST } from '@/app/api/reminders/shifts/route';
import Entry from '@/models/Entry';
import PushSubscription from '@/models/PushSubscription';
import ShiftReminder from '@/models/ShiftReminder';
import { getReminderWindow, getShiftStart, isPushEndpoint } from '@/lib/reminderUtils';
import { sendShiftReminders } from '@/lib/sendShiftReminders';

jest.mock('web-push', () => ({ __esModule: true, default: { sendNotification: jest.fn() } }));
jest.mock('@/lib/dbConnect', () => ({ __esModule: true, default: jest.fn() }));
jest.mock('@/lib/pushSubscriptions', () => ({ getPushConfig: () => null }));
jest.mock('@/models/Entry', () => ({ __esModule: true, default: { find: jest.fn(), exists: jest.fn() } }));
jest.mock('@/models/PushSubscription', () => ({ __esModule: true, default: { find: jest.fn(), exists: jest.fn() } }));
jest.mock('@/models/ShiftReminder', () => ({ __esModule: true, default: { updateOne: jest.fn() } }));

const config = { publicKey: 'public', privateKey: 'private', subject: 'mailto:local@example.invalid' };
const now = new Date('2026-03-28T07:15:00Z');
const shiftStartsAt = new Date('2026-03-29T07:00:00Z');
const shift = { _id: new Types.ObjectId(), userId: 'owner', date: '2026-03-29', shiftStartsAt };
const device = { _id: 'browser', endpoint: 'https://fcm.googleapis.com/fcm/send/subscription' };
const entryFind = jest.requireMock<{ default: { find: jest.Mock } }>('@/models/Entry').default.find;

beforeEach(() => {
  jest.resetAllMocks();
  entryFind.mockReturnValue({ select: () => ({ lean: () => ({ cursor: () => [shift] }) }) });
  jest.mocked(Entry.exists).mockResolvedValue({ _id: shift._id });
  jest
    .mocked(PushSubscription.find)
    .mockReturnValue({ lean: async () => [device] } as ReturnType<typeof PushSubscription.find>);
  jest.mocked(PushSubscription.exists).mockResolvedValue({ _id: device._id });
});

test('uses the shift’s own local time and the offset on the shift date', () => {
  expect(getShiftStart('2026-03-29', '09:00', 'Europe/Amsterdam')).toEqual(shiftStartsAt);
  expect(getShiftStart('2026-03-28', '09:00', 'Europe/Amsterdam').toISOString()).toBe('2026-03-28T08:00:00.000Z');
  expect(getReminderWindow(now)).toEqual({
    $gt: new Date('2026-03-29T06:15:00Z'),
    $lte: new Date('2026-03-29T07:15:00Z'),
  });
});

test('only accepts HTTPS endpoints at supported push providers', () => {
  expect(isPushEndpoint('https://web.push.apple.com/some-id')).toBe(true);
  expect(isPushEndpoint('https://updates.push.services.mozilla.com/wpush/v2/some-id')).toBe(true);
  expect(isPushEndpoint('http://fcm.googleapis.com/fcm/send/some-id')).toBe(false);
  expect(isPushEndpoint('https://fcm.googleapis.com.example.invalid/some-id')).toBe(false);
  expect(isPushEndpoint('https://localhost/some-id')).toBe(false);
});

test('sends one reminder per device for a due shift, even when scheduler invocations overlap', async () => {
  const claims = jest.mocked(ShiftReminder.updateOne);
  claims.mockResolvedValueOnce({} as Awaited<ReturnType<typeof ShiftReminder.updateOne>>);
  claims.mockResolvedValueOnce({} as Awaited<ReturnType<typeof ShiftReminder.updateOne>>);
  claims.mockRejectedValueOnce(new MongoServerError({ code: 11000, message: 'Duplicate delivery ID' }));

  expect(await sendShiftReminders(config, now)).toBe(1);
  expect(await sendShiftReminders(config, now)).toBe(0);
  expect(Entry.find).toHaveBeenCalledWith({ isDraft: true, statementId: null, shiftStartsAt: getReminderWindow(now) });
  expect(PushSubscription.find).toHaveBeenCalledWith({ userId: 'owner' });
  expect(webPush.sendNotification).toHaveBeenCalledTimes(1);
  expect(webPush.sendNotification).toHaveBeenCalledWith(
    device,
    expect.stringContaining('"month":"2026-03"'),
    expect.objectContaining({ vapidDetails: config }),
  );
});

test('does not send if the shift was confirmed or deleted after the scheduler selected it', async () => {
  jest.mocked(Entry.exists).mockResolvedValue(null);
  expect(await sendShiftReminders(config, now)).toBe(0);
  expect(webPush.sendNotification).not.toHaveBeenCalled();
});

test('the scheduled endpoint rejects unauthenticated requests without looking up shifts', async () => {
  const env = jest.replaceProperty(process, 'env', { ...process.env, CRON_SECRET: 'test-secret' });
  try {
    expect((await POST(new Request('https://example.invalid/api/reminders/shifts', { method: 'POST' }))).status).toBe(
      401,
    );
    expect(Entry.find).not.toHaveBeenCalled();
  } finally {
    env.restore();
  }
});
