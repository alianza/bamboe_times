'use client';

import { useLinkStatus } from 'next/link';
import { Loader2Icon } from 'lucide-react';
import { cn } from '@/lib/utils';

// Feedback for slow navigations. Must be rendered inside a <Link>; prefetched links skip the pending state.

/** Replaces the icon with a spinner while the parent link navigates */
export function PendingIcon({ children, className }: { children: React.ReactNode; className?: string }) {
  const { pending } = useLinkStatus();
  return pending ? <Loader2Icon aria-hidden="true" className={cn('animate-spin', className)} /> : children;
}

/** Pulses the label while the parent link navigates */
export function PendingLabel({ children }: { children: React.ReactNode }) {
  const { pending } = useLinkStatus();
  return <span className={cn(pending && 'animate-pulse')}>{children}</span>;
}
