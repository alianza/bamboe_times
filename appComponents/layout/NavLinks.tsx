'use client';

import { Suspense } from 'react';
import { useTranslations } from 'next-intl';
import { CalendarDaysIcon, FilePlus2Icon, FileTextIcon, SettingsIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { PendingIcon } from '@/appComponents/common/LinkPending';
import { Link, usePathname } from '@/i18n/navigation';

export const NAV_ITEMS = [
  { href: '/calendar', label: 'calendar', Icon: CalendarDaysIcon },
  { href: '/reports/new', label: 'newReport', Icon: FilePlus2Icon },
  { href: '/statements', label: 'reports', Icon: FileTextIcon },
  { href: '/settings', label: 'settings', Icon: SettingsIcon },
] as const;

function isActive(pathname: string | null, href: string) {
  if (!pathname) return false;
  return pathname === href || pathname.startsWith(`${href}/`);
}

type Variant = 'header' | 'bottom';

function ActiveNavLinks({ variant }: { variant: Variant }) {
  return <NavLinksView variant={variant} pathname={usePathname()} />;
}

function NavLinksView({ variant, pathname }: { variant: Variant; pathname: string | null }) {
  const t = useTranslations('Nav');

  if (variant === 'header') {
    return (
      <nav className="hidden items-center gap-1 md:flex">
        {NAV_ITEMS.map(({ href, label, Icon }) => (
          <Link
            key={href}
            href={href}
            className={cn(
              'flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground',
              isActive(pathname, href) && 'bg-muted text-foreground',
            )}
          >
            <PendingIcon className="size-4">
              <Icon className="size-4" />
            </PendingIcon>
            {t(label)}
          </Link>
        ))}
      </nav>
    );
  }

  return (
    <nav className="fixed inset-x-0 bottom-[env(safe-area-inset-bottom)] z-40 grid grid-cols-4 border-t bg-background/95 pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)] backdrop-blur md:hidden">
      {NAV_ITEMS.map(({ href, label, Icon }) => (
        <Link
          key={href}
          href={href}
          className={cn(
            'flex flex-col items-center gap-1 py-2 text-xs text-muted-foreground',
            isActive(pathname, href) && 'text-primary',
          )}
        >
          <PendingIcon className="size-5">
            <Icon className="size-5" />
          </PendingIcon>
          {t(label)}
        </Link>
      ))}
    </nav>
  );
}

/**
 * Navigation links: inline in the header on desktop, a bottom tab bar on mobile.
 * The pathname is only known at runtime, so the links render without an active state while prerendering.
 */
function NavLinks({ variant }: { variant: Variant }) {
  return (
    <Suspense fallback={<NavLinksView variant={variant} pathname={null} />}>
      <ActiveNavLinks variant={variant} />
    </Suspense>
  );
}

export default NavLinks;
