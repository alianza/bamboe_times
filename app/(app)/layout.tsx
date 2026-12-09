import { Suspense } from 'react';
import type { Viewport } from 'next';
import Link from 'next/link';
import { DogIcon } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import NavLinks from '@/appComponents/layout/NavLinks';
import PwaThemeColor from '@/appComponents/layout/PwaThemeColor';
import UserMenu from '@/appComponents/layout/UserMenu';
import { getSettings } from '@/lib/data/settings';
import { getCurrentUser } from '@/lib/serverUtils';
import { THEME_COLOR_PALETTE } from '@/models/constants/themeColors';

export const viewport: Viewport = { viewportFit: 'cover' };

async function CurrentUserMenu() {
  const { name, email, image } = await getCurrentUser();
  return <UserMenu name={name} email={email} image={image} />;
}

/**
 * Applies the user's theme color to the whole page through `:root:has([data-theme-color])` in globals.css,
 * so the layout and pages don't have to wait for the settings
 */
async function ThemeColor() {
  const { themeColor } = await getSettings();
  return (
    <>
      <span hidden data-theme-color={themeColor} />
      <PwaThemeColor color={THEME_COLOR_PALETTE[themeColor].swatch} />
    </>
  );
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-full flex-1 flex-col pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)]">
      <Suspense>
        <ThemeColor />
      </Suspense>
      <header className="sticky top-0 z-40 border-b bg-background/95 pt-[env(safe-area-inset-top)] backdrop-blur">
        <div className="mx-auto flex h-14 max-w-5xl items-center gap-4 px-4">
          <Link href="/calendar" className="flex items-center gap-2 font-semibold">
            <DogIcon className="size-5 text-primary" />
            Bamboe Times
          </Link>
          <NavLinks variant="header" />
          <div className="ml-auto">
            <Suspense fallback={<Skeleton className="size-8 rounded-full" />}>
              <CurrentUserMenu />
            </Suspense>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pt-4 pb-[calc(6rem+env(safe-area-inset-bottom))] md:pb-[calc(2rem+env(safe-area-inset-bottom))]">
        {children}
      </main>
      <NavLinks variant="bottom" />
    </div>
  );
}
