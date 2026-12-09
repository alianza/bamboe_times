import { useSyncExternalStore } from 'react';
import { toDateKey } from '@/lib/commonUtils';
import type { DateKey } from '@/lib/types';

function subscribe(onChange: () => void) {
  let timer: ReturnType<typeof setTimeout>;
  function schedule() {
    const now = new Date();
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    timer = setTimeout(refresh, midnight.getTime() - now.getTime());
  }
  function refresh() {
    clearTimeout(timer);
    onChange();
    schedule();
  }
  schedule();
  document.addEventListener('visibilitychange', refresh);
  return () => {
    clearTimeout(timer);
    document.removeEventListener('visibilitychange', refresh);
  };
}

/**
 * Today's date key, computed on the client to use the user's timezone. Null while rendering on the server.
 */
export function useToday(): DateKey | null {
  return useSyncExternalStore(
    subscribe,
    () => toDateKey(new Date()),
    () => null,
  );
}
