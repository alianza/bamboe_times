'use client';

import { ThemeProvider } from 'next-themes';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';

function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <TooltipProvider>{children}</TooltipProvider>
      <Toaster
        position="bottom-center"
        mobileOffset={{ bottom: 'calc(5rem + env(safe-area-inset-bottom))' }}
        richColors
        closeButton
      />
    </ThemeProvider>
  );
}

export default Providers;
