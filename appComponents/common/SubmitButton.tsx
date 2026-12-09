'use client';

import { useFormStatus } from 'react-dom';
import { Loader2Icon } from 'lucide-react';
import { Button } from '@/components/ui/button';

type SubmitButtonProps = React.ComponentProps<typeof Button> & { pending?: boolean };

/**
 * A submit button that shows a spinner while its form is being submitted
 */
function SubmitButton({ children, pending, disabled, ...props }: SubmitButtonProps) {
  const status = useFormStatus();
  const isPending = pending ?? status.pending;

  return (
    <Button type="submit" disabled={isPending || disabled} {...props}>
      {isPending && <Loader2Icon className="animate-spin" />}
      {children}
    </Button>
  );
}

export default SubmitButton;
