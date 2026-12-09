import { Suspense } from 'react';
import type { Metadata } from 'next';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { FormSkeleton } from '@/appComponents/common/PageSkeletons';
import SettingsForm from '@/appComponents/forms/SettingsForm';
import { getSettings } from '@/lib/data/settings';

export const metadata: Metadata = { title: 'Settings' };

async function SettingsSection() {
  const settings = await getSettings();
  return <SettingsForm settings={settings} />;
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
