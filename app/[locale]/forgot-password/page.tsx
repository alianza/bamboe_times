import type { Metadata } from 'next';
import { useTranslations } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { CardContent } from '@/components/ui/card';
import AuthCard, { authLinkClassName } from '@/appComponents/layout/AuthCard';
import ForgotPasswordForm from '@/appComponents/forms/ForgotPasswordForm';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Auth.forgotPassword');
  return { title: t('metaTitle') };
}

export default function ForgotPasswordPage() {
  const t = useTranslations('Auth.forgotPassword');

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
      <CardContent>
        <ForgotPasswordForm />
      </CardContent>
    </AuthCard>
  );
}
