'use client';

import { useActionState, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { Input } from '@/components/ui/input';
import FormField from '@/appComponents/common/FormField';
import FormError from '@/appComponents/common/FormError';
import SubmitButton from '@/appComponents/common/SubmitButton';
import { authLinkClassName } from '@/appComponents/layout/AuthCard';
import { signInWithPassword } from '@/lib/actions/auth';

function PasswordSignInForm() {
  const [state, formAction, isPending] = useActionState(signInWithPassword, null);
  // Controlled, so the email is kept when the sign in fails
  const [email, setEmail] = useState('');
  const t = useTranslations('Auth.form');

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <FormError message={state?.success === false ? state.error : null} />
      <FormField id="email" label={t('email')} required>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </FormField>
      <FormField
        id="password"
        label={t('password')}
        required
        hint={
          <Link href="/forgot-password" className={authLinkClassName}>
            {t('forgotPassword')}
          </Link>
        }
      >
        <Input id="password" name="password" type="password" autoComplete="current-password" required />
      </FormField>
      <SubmitButton pending={isPending} className="w-full">
        {t('signIn')}
      </SubmitButton>
    </form>
  );
}

export default PasswordSignInForm;
