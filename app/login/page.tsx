import { Suspense } from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import SubmitButton from '@/appComponents/common/SubmitButton';
import FormError from '@/appComponents/common/FormError';
import AuthCard, { authLinkClassName } from '@/appComponents/layout/AuthCard';
import PasswordSignInForm from '@/appComponents/forms/PasswordSignInForm';
import { signInWithDevLogin, signInWithGoogle } from '@/lib/actions/auth';
import { devLoginEnabled } from '@/auth';

export const metadata: Metadata = { title: 'Sign in' };

const ERROR_MESSAGES: Record<string, string> = {
  OAuthAccountNotLinked: 'This email already has an account with a password. Please sign in with your password.',
  AccessDenied: 'Access denied.',
};

type LoginSearchParams = Promise<{ error?: string }>;

async function LoginError({ searchParams }: { searchParams: LoginSearchParams }) {
  const { error } = await searchParams;
  return (
    <FormError
      message={error ? (ERROR_MESSAGES[error] ?? 'Something went wrong while signing in. Please try again.') : null}
    />
  );
}
function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z"
      />
      <path fill="#FBBC05" d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.18a11 11 0 0 0 0 9.88l3.66-2.84z" />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15A10.9 10.9 0 0 0 12 1 11 11 0 0 0 2.18 7.06l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z"
      />
    </svg>
  );
}

export default function LoginPage({ searchParams }: { searchParams: LoginSearchParams }) {
  return (
    <AuthCard
      description="Register your hours & treatments and report your earnings."
      footer={
        <div className="space-y-2 text-center">
          <p>
            No account yet?{' '}
            <Link href="/signup" className={authLinkClassName}>
              Sign up
            </Link>
          </p>
          <Link href="/#sample" className={authLinkClassName}>
            Try the sample without signing in
          </Link>
        </div>
      }
    >
      <CardContent className="flex flex-col gap-4">
        <Suspense fallback={null}>
          <LoginError searchParams={searchParams} />
        </Suspense>
        <PasswordSignInForm />
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <Separator className="flex-1" />
          or
          <Separator className="flex-1" />
        </div>
        <form action={signInWithGoogle}>
          <SubmitButton variant="outline" className="w-full">
            <GoogleIcon />
            Continue with Google
          </SubmitButton>
        </form>
        {devLoginEnabled && (
          <form action={signInWithDevLogin} className="flex flex-col gap-2 rounded-md border border-dashed p-3">
            <p className="text-xs text-muted-foreground">Local development only</p>
            <Input name="email" type="email" required defaultValue="demo@bamboe.local" aria-label="Dev email" />
            <SubmitButton variant="secondary">Dev login</SubmitButton>
          </form>
        )}
      </CardContent>
    </AuthCard>
  );
}
