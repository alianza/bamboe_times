import type { Metadata } from 'next';
import { useTranslations } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { CardContent } from '@/components/ui/card';
import AuthCard, { authLinkClassName } from '@/appComponents/layout/AuthCard';
import SignUpForm from '@/appComponents/forms/SignUpForm';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Auth.signup');
  return { title: t('metaTitle') };
}

export default function SignUpPage() {
  const t = useTranslations('Auth.signup');

  return (
    <AuthCard
      title={t('title')}
      description={t('description')}
      footer={
        <>
          {t('haveAccount')}&nbsp;
          <Link href="/login" className={authLinkClassName}>
            {t('signIn')}
          </Link>
        </>
      }
    >
      <CardContent>
        <SignUpForm />
      </CardContent>
    </AuthCard>
  );
}
