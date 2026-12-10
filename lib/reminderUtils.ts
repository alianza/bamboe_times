import { TZDate } from '@date-fns/tz';
import type { DateKey } from './types';

const HOUR = 60 * 60 * 1000;

export function getShiftStart(date: DateKey, time: string, timeZone: string): Date {
  const [year, month, day] = date.split('-').map(Number);
  const [hour, minute] = time.split(':').map(Number);
  return new Date(new TZDate(year, month - 1, day, hour, minute, timeZone).getTime());
}

/** Catch up on a delayed or skipped schedule without sending stale reminders. */
export function getReminderWindow(now: Date) {
  return { $gt: new Date(now.getTime() + 23 * HOUR), $lte: new Date(now.getTime() + 24 * HOUR) };
}

const pushHosts = ['fcm.googleapis.com', 'push.services.mozilla.com', 'push.apple.com', 'notify.windows.com'];

export function isPushEndpoint(endpoint: string): boolean {
  const url = URL.parse(endpoint);
  return (
    endpoint.length <= 2048 &&
    !!url &&
    url.protocol === 'https:' &&
    !url.port &&
    !url.username &&
    !url.password &&
    !url.hash &&
    pushHosts.some((host) => url.hostname === host || url.hostname.endsWith(`.${host}`))
  );
}
