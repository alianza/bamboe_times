import { timingSafeEqual } from 'node:crypto';
import { getPushConfig } from '@/lib/pushSubscriptions';
import { sendShiftReminders } from '@/lib/sendShiftReminders';

export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET;
  const expected = Buffer.from(`Bearer ${secret}`);
  const actual = Buffer.from(request.headers.get('authorization') ?? '');
  if (!secret || actual.length !== expected.length || !timingSafeEqual(expected, actual)) {
    return new Response('Unauthorized', { status: 401 });
  }

  const config = getPushConfig();
  if (!config) return new Response('Push is not configured', { status: 503 });

  return Response.json({ sent: await sendShiftReminders(config) });
}
