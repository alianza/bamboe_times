import Link from 'next/link';
import type { Metadata } from 'next';
import { CardContent } from '@/components/ui/card';
import AuthCard, { authLinkClassName } from '@/appComponents/layout/AuthCard';
import SignUpForm from '@/appComponents/forms/SignUpForm';

export const metadata: Metadata = { title: 'Sign up' };

export default function SignUpPage() {
  return (
    <AuthCard
      title="Create an account"
      description="Sign up with your email address and a password."
      footer={
        <>
          Already have an account?&nbsp;
          <Link href="/login" className={authLinkClassName}>
            Sign in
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
