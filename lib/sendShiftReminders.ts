import 'server-only';
import { createHash } from 'node:crypto';
import { MongoServerError } from 'mongodb';
import webPush from 'web-push';
import Entry from '@/models/Entry';
import PushSubscription from '@/models/PushSubscription';
import ShiftReminder from '@/models/ShiftReminder';
import dbConnect from './dbConnect';
import { getReminderWindow, isPushEndpoint } from './reminderUtils';
import type { getPushConfig } from './pushSubscriptions';

export async function sendShiftReminders(config: NonNullable<ReturnType<typeof getPushConfig>>, now = new Date()) {
  await dbConnect();
  const drafts = Entry.find({ isDraft: true, statementId: null, shiftStartsAt: getReminderWindow(now) })
    .select('userId date shiftStartsAt')
    .lean()
    .cursor();
  let sent = 0;
  for await (const { _id, userId, date, shiftStartsAt } of drafts) {
    if (!shiftStartsAt) continue;
    const devices = await PushSubscription.find({ userId }).lean();
    for (const device of devices) {
      if (!isPushEndpoint(device.endpoint)) continue;
      const key = createHash('sha256').update(`${_id}:${shiftStartsAt.toISOString()}:${device._id}`).digest('hex');
      try {
        // A duplicate upsert means another run holds the lease or already sent this reminder.
        await ShiftReminder.updateOne(
          { _id: key, sentAt: null, retryAt: { $lte: now } },
          { $set: { retryAt: new Date(Date.now() + 5 * 60 * 1000), expiresAt: shiftStartsAt } },
          { upsert: true },
        );
      } catch (error) {
        if (error instanceof MongoServerError && error.code === 11000) continue;
        throw error;
      }

      if (
        !(await Entry.exists({ _id, userId, isDraft: true, statementId: null, shiftStartsAt })) ||
        !(await PushSubscription.exists({ _id: device._id, userId }))
      )
        continue;

      try {
        await webPush.sendNotification(device, JSON.stringify({ month: date.slice(0, 7), tag: key }), {
          vapidDetails: config,
          TTL: 60 * 60,
          topic: key.slice(0, 32),
          timeout: 5000,
        });
      } catch (error) {
        if (error instanceof webPush.WebPushError && (error.statusCode === 404 || error.statusCode === 410)) {
          await PushSubscription.deleteOne({ _id: device._id, userId });
        } else {
          console.error('Shift reminder delivery failed; it can be retried if it is still due.');
        }
        continue;
      }

      await ShiftReminder.updateOne({ _id: key }, { sentAt: new Date() });
      sent++;
    }
  }
  return sent;
}
