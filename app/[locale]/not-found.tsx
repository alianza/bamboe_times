import { useTranslations } from 'next-intl';
import { SearchXIcon } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import StatusMessage from '@/appComponents/common/StatusMessage';
import { Link } from '@/i18n/navigation';

export default function NotFound() {
  const t = useTranslations('NotFound');
  return (
    <main className="flex flex-1 flex-col">
      <StatusMessage Icon={SearchXIcon} title={t('pageTitle')} description={t('pageDescription')}>
        <Link href="/" className={buttonVariants()}>
          {t('goHome')}
        </Link>
      </StatusMessage>
    </main>
  );
}
