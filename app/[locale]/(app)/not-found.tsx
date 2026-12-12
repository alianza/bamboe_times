import { useTranslations } from 'next-intl';
import { SearchXIcon } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import StatusMessage from '@/appComponents/common/StatusMessage';
import { Link } from '@/i18n/navigation';

export default function NotFound() {
  const t = useTranslations('NotFound');
  return (
    <StatusMessage Icon={SearchXIcon} title={t('title')} description={t('description')}>
      <Link href="/statements" className={buttonVariants({ variant: 'outline' })}>
        {t('allReports')}
      </Link>
      <Link href="/calendar" className={buttonVariants()}>
        {t('goToCalendar')}
      </Link>
    </StatusMessage>
  );
}
