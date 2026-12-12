import { defineRouting } from 'next-intl/routing';

/** Remembers the chosen language for a year */
export const LOCALE_COOKIE = { name: 'NEXT_LOCALE', maxAge: 60 * 60 * 24 * 365, sameSite: 'lax' } as const;

export const routing = defineRouting({
  locales: ['en', 'nl', 'uk', 'pt'],
  defaultLocale: 'en',
  // English pages keep their URLs (/calendar), Dutch pages are prefixed (/nl/calendar)
  localePrefix: 'as-needed',
  localeCookie: LOCALE_COOKIE,
});

export type Locale = (typeof routing.locales)[number];

export const LOCALE_NAMES: Record<Locale, string> = {
  en: 'English',
  nl: 'Nederlands',
  uk: 'Українська',
  pt: 'Português',
};
