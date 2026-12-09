'use client';

import { useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { TriangleAlertIcon } from 'lucide-react';
import { Button, buttonVariants } from '@/components/ui/button';
import { Link } from '@/i18n/navigation';
import StatusMessage from './StatusMessage';

/** Fallback UI for error.tsx files */
function RouteError({ error, retry }: { error: unknown; retry: () => void }) {
  const t = useTranslations('RouteError');

  useEffect(() => {
    console.error(error);
  }, [error]);

  const digest = error instanceof Error && 'digest' in error ? String(error.digest) : null;

  return (
    <StatusMessage
      Icon={TriangleAlertIcon}
      title={t('title')}
      description={
        <>
          {t('description')}
          {digest && <span className="mt-1 block text-xs">{t('errorCode', { digest })}</span>}
        </>
      }
    >
      <Button onClick={() => retry()}>{t('retry')}</Button>
      <Link href="/" className={buttonVariants({ variant: 'outline' })}>
        {t('goToCalendar')}
      </Link>
    </StatusMessage>
  );
}

export default RouteError;
