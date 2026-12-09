'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { TriangleAlertIcon } from 'lucide-react';
import { Button, buttonVariants } from '@/components/ui/button';
import StatusMessage from './StatusMessage';

/** Fallback UI for error.tsx files */
function RouteError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const digest = error instanceof Error && 'digest' in error ? String(error.digest) : null;

  return (
    <StatusMessage
      Icon={TriangleAlertIcon}
      title="Something went wrong"
      description={
        <>
          This page couldn&apos;t be loaded. Check your connection and try again.
          {digest && <span className="mt-1 block text-xs">Error code: {digest}</span>}
        </>
      }
    >
      <Button onClick={() => retry()}>Try again</Button>
      <Link href="/" className={buttonVariants({ variant: 'outline' })}>
        Go to calendar
      </Link>
    </StatusMessage>
  );
}

export default RouteError;
