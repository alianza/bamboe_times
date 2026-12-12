'use client';

import { useActionState, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Input } from '@/components/ui/input';
import FormField from '@/appComponents/common/FormField';
import FormError from '@/appComponents/common/FormError';
import SubmitButton from '@/appComponents/common/SubmitButton';
import { signUp } from '@/lib/actions/auth';
import { PASSWORD_MIN_LENGTH } from '@/lib/commonUtils';

function SignUpForm() {
  const [state, formAction, isPending] = useActionState(signUp, null);
  // Controlled, so the values are kept when the sign up fails
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const t = useTranslations('Auth.form');

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <FormError message={state?.success === false ? state.error : null} />
      <FormField id="name" label={t('name')}>
        <Input
          id="name"
          name="name"
          type="text"
          autoComplete="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </FormField>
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
      <FormField id="password" label={t('password')} hint={t('passwordHint', { min: PASSWORD_MIN_LENGTH })} required>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={PASSWORD_MIN_LENGTH}
          required
        />
      </FormField>
      <FormField id="confirmPassword" label={t('repeatPassword')} required>
        <Input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          minLength={PASSWORD_MIN_LENGTH}
          required
        />
      </FormField>
      <SubmitButton pending={isPending} className="w-full">
        {t('createAccount')}
      </SubmitButton>
    </form>
  );
}

export default SignUpForm;
