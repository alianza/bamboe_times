import 'server-only';
import { cookies } from 'next/headers';
import dbConnect from './dbConnect';
import PushSubscription from '@/models/PushSubscription';

const deviceCookie = 'bamboe-push-device';

export function getPushConfig() {
  const {
    VAPID_PUBLIC_KEY: publicKey,
    VAPID_PRIVATE_KEY: privateKey,
    VAPID_SUBJECT: subject,
    CRON_SECRET,
  } = process.env;
  return publicKey && privateKey && subject && CRON_SECRET ? { publicKey, privateKey, subject } : null;
}

export async function getPushDeviceId() {
  return (await cookies()).get(deviceCookie)?.value;
}

export async function setPushDeviceId(id: string) {
  (await cookies()).set(deviceCookie, id, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 365 * 24 * 60 * 60,
  });
}

export async function removePushDevice(userId: string) {
  const id = await getPushDeviceId();
  if (!id) return;
  await dbConnect();
  await PushSubscription.deleteOne({ _id: id, userId });
  (await cookies()).delete(deviceCookie);
}
