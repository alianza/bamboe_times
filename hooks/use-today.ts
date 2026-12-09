import { useSyncExternalStore } from 'react';
import { toDateKey } from '@/lib/commonUtils';
import type { DateKey } from '@/lib/types';

const subscribeNoop = () => () => {};

/**
 * Today's date key, computed on the client to use the user's timezone. Null while rendering on the server.
 */
export function useToday(): DateKey | null {
  return useSyncExternalStore(
    subscribeNoop,
    () => toDateKey(new Date()),
    () => null,
  );
}
