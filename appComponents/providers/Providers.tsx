'use client';

import { ThemeProvider } from 'next-themes';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { useIsMobile } from '@/hooks/use-mobile';

const mobileToastOffset = { top: 'calc(4.5rem + env(safe-area-inset-top))' };

function Providers({ children }: { children: React.ReactNode }) {
  const isMobile = useIsMobile();

  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <TooltipProvider>{children}</TooltipProvider>
      <Toaster
        position={isMobile ? 'top-center' : 'bottom-center'}
        offset={isMobile ? mobileToastOffset : undefined}
        mobileOffset={mobileToastOffset}
        richColors
        closeButton
      />
    </ThemeProvider>
  );
}

export default Providers;
