'use client';

import { useEffect } from 'react';
import { MOBILE_MEDIA_QUERY } from '@/hooks/use-mobile';
import type { ThemeColor } from '@/models/constants/themeColors';

type PwaThemeColorProps = { themeColor: ThemeColor; color: string };

export default function PwaThemeColor({ themeColor, color }: PwaThemeColorProps) {
  useEffect(() => {
    const meta = document.createElement('meta');
    meta.name = 'theme-color';
    meta.content = color;
    meta.media = `${MOBILE_MEDIA_QUERY}, (pointer: coarse)`;
    // The browser uses the first matching tag; keep Next.js's viewport colors as fallbacks.
    document.head.prepend(meta);
    return () => meta.remove();
  }, [color]);

  return (
    <>
      {/* Colors the whole page via globals.css; ignored inside routes Next.js keeps hidden (React Activity) */}
      <span hidden data-theme-color={themeColor} />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-40 h-[env(safe-area-inset-bottom)]"
        style={{ backgroundColor: color }}
      />
    </>
  );
}
