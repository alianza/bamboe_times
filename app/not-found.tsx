import Link from 'next/link';
import { SearchXIcon } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import StatusMessage from '@/appComponents/common/StatusMessage';

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col">
      <StatusMessage Icon={SearchXIcon} title="Page not found" description="This page doesn't exist.">
        <Link href="/" className={buttonVariants()}>
          Go to Bamboe Times
        </Link>
      </StatusMessage>
    </main>
  );
}
