'use client';

import { useEffect } from 'react';
import { toast } from 'sonner';
import type { ActionState } from './types';

/**
 * Show a toast with the message or error of a server action result
 * @param state {ActionState} - The state returned by useActionState
 * @param onSuccess {function} - Optional callback when the action succeeded
 */
export function useActionToast<T>(state: ActionState<T>, onSuccess?: (data?: T) => void) {
  useEffect(() => {
    if (!state) return;
    if (state.success) {
      if (state.message) toast.success(state.message);
      onSuccess?.(state.data);
    } else {
      toast.error(state.error);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only react to new action results
  }, [state]);
}
