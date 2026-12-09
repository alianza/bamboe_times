'use client';

import { useEffect } from 'react';
import { MOBILE_MEDIA_QUERY } from '@/hooks/use-mobile';

export default function PwaThemeColor({ color }: { color: string }) {
  useEffect(() => {
    const meta = document.createElement('meta');
    meta.name = 'theme-color';
    meta.content = color;
    meta.media = `${MOBILE_MEDIA_QUERY}, (pointer: coarse)`;
    // The browser uses the first matching tag; keep Next.js's viewport colors as fallbacks.
    document.head.prepend(meta);
    return () => meta.remove();
  }, [color]);

  return null;
}
