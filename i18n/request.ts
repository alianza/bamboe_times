import { hasLocale } from 'next-intl';
import { getRequestConfig } from 'next-intl/server';
import { locale as rootLocale } from 'next/root-params';
import { routing } from './routing';

/**
 * The locale comes from the [locale] root segment, so pages can still be prerendered.
 * Server Actions can't read root params and pass the locale explicitly, see lib/serverUtils.ts#getActionTranslations
 */
export default getRequestConfig(async ({ locale }) => {
  const requested = locale ?? (await rootLocale());
  const resolved = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;

  return {
    locale: resolved,
    messages: (await import(`../messages/${resolved}.json`)).default,
    timeZone: 'Europe/Amsterdam',
  };
});
