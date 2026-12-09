import { Suspense } from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { io } from 'next/cache';
import { CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { buttonVariants } from '@/components/ui/button';
import AuthCard, { authLinkClassName } from '@/appComponents/layout/AuthCard';
import ResetPasswordForm from '@/appComponents/forms/ResetPasswordForm';
import { isResetTokenValid } from '@/lib/data/passwordReset';

export const metadata: Metadata = { title: 'Choose a new password' };

type ResetPasswordSearchParams = Promise<{ token?: string }>;

async function ResetPasswordContent({ searchParams }: { searchParams: ResetPasswordSearchParams }) {
  const { token } = await searchParams;
  await io();

  if (!token || !(await isResetTokenValid(token))) {
    return (
      <CardContent className="flex flex-col gap-3 text-center">
        <p className="text-sm text-muted-foreground">This link is invalid or has expired.</p>
        <Link href="/forgot-password" className={buttonVariants()}>
          Request a new link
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
  return (
    <AuthCard
      title="Choose a new password"
      description="After saving you're signed in right away."
      footer={
        <Link href="/login" className={authLinkClassName}>
          Back to sign in
        </Link>
      }
    >
      <Suspense fallback={<Skeleton className="mx-4 h-40" />}>
        <ResetPasswordContent searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
}
