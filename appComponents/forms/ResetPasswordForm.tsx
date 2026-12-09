'use client';

import { useActionState } from 'react';
import { Input } from '@/components/ui/input';
import FormField from '@/appComponents/common/FormField';
import FormError from '@/appComponents/common/FormError';
import SubmitButton from '@/appComponents/common/SubmitButton';
import { resetPassword } from '@/lib/actions/auth';
import { PASSWORD_MIN_LENGTH } from '@/lib/commonUtils';

function ResetPasswordForm({ token }: { token: string }) {
  const [state, formAction, isPending] = useActionState(resetPassword, null);

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <FormError message={state?.success === false ? state.error : null} />
      <input type="hidden" name="token" value={token} />
      <FormField id="password" label="New password" hint={`At least ${PASSWORD_MIN_LENGTH} characters`} required>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={PASSWORD_MIN_LENGTH}
          required
        />
      </FormField>
      <FormField id="confirmPassword" label="Repeat new password" required>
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
        Save password & sign in
      </SubmitButton>
    </form>
  );
}

export default ResetPasswordForm;
