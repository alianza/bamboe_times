'use client';

import { useSyncExternalStore, useTransition } from 'react';
import { BellIcon, BellOffIcon } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { disableShiftReminders, enableShiftReminders } from '@/lib/actions/reminders';

const subscribeNoop = () => () => {};
const getSupport = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

function decodeKey(key: string) {
  const base64 = key.replaceAll('-', '+').replaceAll('_', '/');
  return Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
}

export default function ShiftReminderSettings({ publicKey, enabled }: { publicKey: string | null; enabled: boolean }) {
  const supported = useSyncExternalStore(subscribeNoop, getSupport, () => null);
  const [pending, startTransition] = useTransition();

  const changeReminders = () =>
    startTransition(async () => {
      try {
        if (enabled) {
          const result = await disableShiftReminders();
          if (!result.success) {
            toast.error(result.error);
            return;
          }
          toast.success('Shift reminders disabled on this device');
          return;
        }

        if (!publicKey || !supported) return;
        if ((await Notification.requestPermission()) !== 'granted') {
          toast.error('Allow notifications in your browser or device settings first.');
          return;
        }

        await navigator.serviceWorker.register('/sw.js');
        const { pushManager } = await navigator.serviceWorker.ready;
        const applicationServerKey = decodeKey(publicKey);
        let subscription = await pushManager.getSubscription();
        if (subscription) {
          const existingKey = subscription.options.applicationServerKey;
          if (!existingKey || new Uint8Array(existingKey).toString() !== applicationServerKey.toString()) {
            await subscription.unsubscribe();
            subscription = null;
          }
        }
        subscription ??= await pushManager.subscribe({ userVisibleOnly: true, applicationServerKey });
        const result = await enableShiftReminders(
          subscription.toJSON(),
          Intl.DateTimeFormat().resolvedOptions().timeZone,
        );
        if (!result.success) {
          toast.error(result.error);
          return;
        }
        toast.success('Shift reminders enabled on this device');
      } catch {
        toast.error('Could not update shift reminders. Check your notification settings and try again.');
      }
    });

  return (
    <section className="space-y-3 border-t pt-4" aria-labelledby="shift-reminders-title">
      <div>
        <h2 id="shift-reminders-title" className="font-medium">
          Shift reminders
        </h2>
        <p className="text-sm text-muted-foreground">
          Get a push notification about 24 hours before a draft shift with a start time. Enable reminders on each device
          where you want to get them.
        </p>
      </div>
      {enabled || (publicKey && supported) ? (
        <Button type="button" variant="outline" onClick={changeReminders} disabled={pending}>
          {enabled ? <BellOffIcon /> : <BellIcon />}
          {enabled ? 'Disable reminders on this device' : 'Enable reminders on this device'}
        </Button>
      ) : (
        <p className="text-sm text-muted-foreground">
          {!publicKey
            ? 'Shift reminders are not configured on this server.'
            : supported === false
              ? 'Push is unavailable in this browser. On iPhone or iPad, add the app to your Home Screen and open it there.'
              : null}
        </p>
      )}
    </section>
  );
}
