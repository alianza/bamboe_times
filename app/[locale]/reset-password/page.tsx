import { Suspense } from 'react';
import type { Metadata } from 'next';
import { io } from 'next/cache';
import { useTranslations } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { buttonVariants } from '@/components/ui/button';
import AuthCard, { authLinkClassName } from '@/appComponents/layout/AuthCard';
import ResetPasswordForm from '@/appComponents/forms/ResetPasswordForm';
import { isResetTokenValid } from '@/lib/data/passwordReset';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Auth.resetPassword');
  return { title: t('metaTitle') };
}

type ResetPasswordSearchParams = Promise<{ token?: string }>;

async function ResetPasswordContent({ searchParams }: { searchParams: ResetPasswordSearchParams }) {
  const { token } = await searchParams;
  await io();

  if (!token || !(await isResetTokenValid(token))) {
    const t = await getTranslations('Auth.resetPassword');
    return (
      <CardContent className="flex flex-col gap-3 text-center">
        <p className="text-sm text-muted-foreground">{t('invalidLink')}</p>
        <Link href="/forgot-password" className={buttonVariants()}>
          {t('requestNewLink')}
        </Link>
      </CardContent>
    );
  }

  return (
    <CardContent>
      <ResetPasswordForm token={token} />
    </CardContent>
  );
}

export default function ResetPasswordPage({ searchParams }: { searchParams: ResetPasswordSearchParams }) {
  const t = useTranslations('Auth.resetPassword');

  return (
    <AuthCard
      title={t('title')}
      description={t('description')}
      footer={
        <Link href="/login" className={authLinkClassName}>
          {t('backToSignIn')}
        </Link>
      }
    >
      <Suspense fallback={<Skeleton className="mx-4 h-40" />}>
        <ResetPasswordContent searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
}
