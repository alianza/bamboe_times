import Link from 'next/link';
import { SearchXIcon } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import StatusMessage from '@/appComponents/common/StatusMessage';

export default function NotFound() {
  return (
    <StatusMessage
      Icon={SearchXIcon}
      title="Not found"
      description="This page or report doesn't exist (anymore). It may have been deleted."
    >
      <Link href="/statements" className={buttonVariants({ variant: 'outline' })}>
        All reports
      </Link>
      <Link href="/calendar" className={buttonVariants()}>
        Go to calendar
      </Link>
    </StatusMessage>
  );
}
