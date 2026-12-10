'use server';

import { createHash } from 'node:crypto';
import Entry from '@/models/Entry';
import PushSubscription from '@/models/PushSubscription';
import { TIME_REGEX } from '@/models/constants/common';
import { isDateKey, toDateKeyInTimeZone } from '../commonUtils';
import dbConnect from '../dbConnect';
import { getShiftStart, isPushEndpoint } from '../reminderUtils';
import { getPushConfig, removePushDevice, setPushDeviceId } from '../pushSubscriptions';
import { requireAuth } from '../serverUtils';
import type { ActionResult } from '../types';

type BrowserSubscription = { endpoint?: string; keys?: Record<string, string> };

function isPushKey(key: unknown, length: number): key is string {
  return (
    typeof key === 'string' &&
    key.length === Math.ceil((length * 8) / 6) &&
    /^[\w-]+$/.test(key) &&
    Buffer.from(key, 'base64url').length === length
  );
}

export async function enableShiftReminders(subscription: BrowserSubscription, timeZone: string): Promise<ActionResult> {
  const { authQuery } = await requireAuth();
  if (!getPushConfig()) return { success: false, error: 'Shift reminders are not configured on this server.' };

  const { endpoint, keys } = subscription ?? {};
  if (
    typeof endpoint !== 'string' ||
    !isPushEndpoint(endpoint) ||
    !isPushKey(keys?.auth, 16) ||
    !isPushKey(keys?.p256dh, 65)
  ) {
    return { success: false, error: 'This browser did not provide a supported push subscription.' };
  }

  try {
    if (typeof timeZone !== 'string' || !timeZone) return { success: false, error: 'Your time zone is unavailable.' };
    const now = new Date();
    const today = toDateKeyInTimeZone(now, timeZone);
    await dbConnect();
    // Older drafts did not store their time zone. Use this device's zone for those shifts only.
    const unscheduled = Entry.find({ ...authQuery, isDraft: true, date: { $gte: today }, shiftStartsAt: null })
      .select('date startTime')
      .lean()
      .cursor();
    for await (const { _id, date, startTime } of unscheduled) {
      if (!isDateKey(date) || !startTime || !TIME_REGEX.test(startTime)) continue;
      const shiftStartsAt = getShiftStart(date, startTime, timeZone);
      if (shiftStartsAt > now) {
        await Entry.updateOne(
          { _id, ...authQuery, isDraft: true, date, startTime, shiftStartsAt: null },
          { shiftStartsAt, shiftTimeZone: timeZone },
        );
      }
    }

    const id = createHash('sha256').update(endpoint).digest('hex');
    await PushSubscription.updateOne(
      { _id: id, 'keys.auth': keys.auth, 'keys.p256dh': keys.p256dh },
      { $set: { ...authQuery, endpoint, keys: { auth: keys.auth, p256dh: keys.p256dh } } },
      { upsert: true },
    );
    await setPushDeviceId(id);
    return { success: true };
  } catch {
    console.error('Unable to register a push device for shift reminders.');
    return { success: false, error: 'Could not enable shift reminders. Please try again.' };
  }
}

export async function disableShiftReminders(): Promise<ActionResult> {
  const { authQuery } = await requireAuth();
  try {
    await removePushDevice(authQuery.userId);
    return { success: true };
  } catch {
    console.error('Unable to remove a push device for shift reminders.');
    return { success: false, error: 'Could not disable shift reminders. Please try again.' };
  }
}
