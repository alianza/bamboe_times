import Link from 'next/link';
import type { Metadata } from 'next';
import { CardContent } from '@/components/ui/card';
import AuthCard, { authLinkClassName } from '@/appComponents/layout/AuthCard';
import ForgotPasswordForm from '@/appComponents/forms/ForgotPasswordForm';

export const metadata: Metadata = { title: 'Forgot password' };

export default function ForgotPasswordPage() {
  return (
    <AuthCard
      title="Forgot password"
      description="Enter your email address and we'll send you a link to choose a new password."
      footer={
        <Link href="/login" className={authLinkClassName}>
          Back to sign in
        </Link>
      }
    >
      <CardContent>
        <ForgotPasswordForm />
      </CardContent>
    </AuthCard>
  );
}
