import { Suspense } from 'react';
import type { Metadata } from 'next';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { FormSkeleton } from '@/appComponents/common/PageSkeletons';
import SettingsForm from '@/appComponents/forms/SettingsForm';
import ShiftReminderSettings from '@/appComponents/forms/ShiftReminderSettings';
import { getSettings } from '@/lib/data/settings';
import { getPushConfig, getPushDeviceId } from '@/lib/pushSubscriptions';
import { getCurrentUser } from '@/lib/serverUtils';
import dbConnect from '@/lib/dbConnect';
import PushSubscription from '@/models/PushSubscription';

export const metadata: Metadata = { title: 'Settings' };

async function SettingsSection() {
  const [settings, deviceId] = await Promise.all([getSettings(), getPushDeviceId()]);
  let enabled = false;
  if (deviceId) {
    const user = await getCurrentUser();
    await dbConnect();
    enabled = !!(await PushSubscription.exists({ _id: deviceId, userId: user.id }));
  }
  return (
    <div className="space-y-5">
      <SettingsForm settings={settings} />
      <ShiftReminderSettings publicKey={getPushConfig()?.publicKey ?? null} enabled={enabled} />
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Settings</CardTitle>
        <CardDescription>
          Your rates are used as defaults for new entries. Changing them won&apos;t affect existing entries.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Suspense fallback={<FormSkeleton fields={8} />}>
          <SettingsSection />
        </Suspense>
      </CardContent>
    </Card>
  );
}
