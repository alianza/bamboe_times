'use client';

import { useTranslations } from 'next-intl';
import { ThemeProvider } from 'next-themes';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { useIsMobile } from '@/hooks/use-mobile';

const mobileToastOffset = { top: 'calc(4.5rem + env(safe-area-inset-top))' };
/**
 * The theme script only needs to run from the server HTML. On the client it's marked as data, so React doesn't warn
 * about rendering a script when the root layout re-mounts (e.g. when switching language).
 */
const themeScriptProps = typeof window === 'undefined' ? undefined : { type: 'application/json' };

function Providers({ children }: { children: React.ReactNode }) {
  const t = useTranslations('UI');
  const isMobile = useIsMobile();

  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
      scriptProps={themeScriptProps}
    >
      <TooltipProvider>{children}</TooltipProvider>
      <Toaster
        position={isMobile ? 'top-center' : 'bottom-center'}
        offset={isMobile ? mobileToastOffset : undefined}
        mobileOffset={mobileToastOffset}
        richColors
        closeButton
        containerAriaLabel={t('notifications')}
        toastOptions={{ classNames: { toast: 'cn-toast' }, closeButtonAriaLabel: t('closeToast') }}
      />
    </ThemeProvider>
  );
}

export default Providers;
