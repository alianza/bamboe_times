import { Suspense } from 'react';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { FormSkeleton } from '@/appComponents/common/PageSkeletons';
import LanguageSelect from '@/appComponents/forms/LanguageSelect';
import SettingsForm from '@/appComponents/forms/SettingsForm';
import { getSettings } from '@/lib/data/settings';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Settings');
  return { title: t('metaTitle') };
}

async function SettingsSection() {
  const settings = await getSettings();
  return <SettingsForm settings={settings} />;
}

export default async function SettingsPage() {
  const t = await getTranslations('Settings');
  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader>
          <CardTitle>{t('title')}</CardTitle>
          <CardDescription>{t('description')}</CardDescription>
        </CardHeader>
        <CardContent>
          <Suspense fallback={<FormSkeleton fields={8} />}>
            <SettingsSection />
          </Suspense>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>{t('language.title')}</CardTitle>
          <CardDescription>{t('language.description')}</CardDescription>
        </CardHeader>
        <CardContent>
          <LanguageSelect />
        </CardContent>
      </Card>
    </div>
  );
}
