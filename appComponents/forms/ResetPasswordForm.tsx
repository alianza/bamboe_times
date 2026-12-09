'use client';

import { useActionState } from 'react';
import { useTranslations } from 'next-intl';
import { Input } from '@/components/ui/input';
import FormField from '@/appComponents/common/FormField';
import FormError from '@/appComponents/common/FormError';
import SubmitButton from '@/appComponents/common/SubmitButton';
import { resetPassword } from '@/lib/actions/auth';
import { PASSWORD_MIN_LENGTH } from '@/lib/commonUtils';

function ResetPasswordForm({ token }: { token: string }) {
  const [state, formAction, isPending] = useActionState(resetPassword, null);
  const t = useTranslations('Auth.form');

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <FormError message={state?.success === false ? state.error : null} />
      <input type="hidden" name="token" value={token} />
      <FormField id="password" label={t('newPassword')} hint={t('passwordHint', { min: PASSWORD_MIN_LENGTH })} required>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={PASSWORD_MIN_LENGTH}
          required
        />
      </FormField>
      <FormField id="confirmPassword" label={t('repeatNewPassword')} required>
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
        {t('savePasswordAndSignIn')}
      </SubmitButton>
    </form>
  );
}

export default ResetPasswordForm;
