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
  const messages = (await import(`../messages/${resolved}.json`)).default;
  const fallback = resolved === routing.defaultLocale ? {} : (await import('../messages/en.json')).default;

  return {
    locale: resolved,
    messages: mergeMessages(fallback, messages),
    timeZone: 'Europe/Amsterdam',
  };
});

function mergeMessages(fallback: Record<string, unknown>, messages: Record<string, unknown>) {
  const merged: Record<string, unknown> = { ...fallback };
  for (const [key, value] of Object.entries(messages)) {
    const base = fallback[key];
    merged[key] =
      value && typeof value === 'object' && !Array.isArray(value) && base && typeof base === 'object' && !Array.isArray(base)
        ? mergeMessages(base as Record<string, unknown>, value as Record<string, unknown>)
        : value;
  }
  return merged;
}
