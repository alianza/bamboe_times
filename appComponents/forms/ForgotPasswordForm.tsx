'use client';

import { useActionState, useState } from 'react';
import { useTranslations } from 'next-intl';
import { MailCheckIcon } from 'lucide-react';
import { Input } from '@/components/ui/input';
import FormField from '@/appComponents/common/FormField';
import FormError from '@/appComponents/common/FormError';
import SubmitButton from '@/appComponents/common/SubmitButton';
import { requestPasswordReset } from '@/lib/actions/auth';

function ForgotPasswordForm() {
  const [state, formAction, isPending] = useActionState(requestPasswordReset, null);
  const [email, setEmail] = useState('');
  const t = useTranslations('Auth.form');

  if (state?.success) {
    return (
      <div className="flex flex-col items-center gap-3 text-center">
        <MailCheckIcon className="size-10 text-primary" />
        <p className="font-medium">{t('checkEmail')}</p>
        <p className="text-sm text-muted-foreground">{state.message}</p>
      </div>
    );
  }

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
      <SubmitButton pending={isPending} className="w-full">
        {t('sendResetLink')}
      </SubmitButton>
    </form>
  );
}

export default ForgotPasswordForm;
