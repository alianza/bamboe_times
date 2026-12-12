'use client';

import { useState, useTransition } from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { Loader2Icon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import type { ActionResult } from '@/lib/types';

type ConfirmButtonProps = Omit<React.ComponentProps<typeof Button>, 'onClick'> & {
  title: string;
  description: React.ReactNode;
  confirmLabel?: string;
  destructive?: boolean;
  /** The action to run after confirming. May also redirect (and never return) */
  action: () => Promise<ActionResult<unknown> | void>;
};

/**
 * A button that asks for confirmation in a dialog before running a (server) action
 */
function ConfirmButton({
  title,
  description,
  confirmLabel,
  destructive,
  action,
  children,
  ...buttonProps
}: ConfirmButtonProps) {
  const t = useTranslations('UI');
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleConfirm = () =>
    startTransition(async () => {
      const result = await action();
      if (result && !result.success) {
        toast.error(result.error);
        return;
      }
      if (result?.message) toast.success(result.message);
      setOpen(false);
    });

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger render={<Button {...buttonProps} />}>{children}</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>{t('cancel')}</AlertDialogCancel>
          <Button variant={destructive ? 'destructive' : 'default'} onClick={handleConfirm} disabled={isPending}>
            {isPending && <Loader2Icon className="animate-spin" />}
            {confirmLabel ?? t('confirm')}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export default ConfirmButton;
