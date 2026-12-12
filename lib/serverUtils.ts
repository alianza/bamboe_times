import 'server-only';
import { cache } from 'react';
import { cookies, headers } from 'next/headers';
import { updateTag } from 'next/cache';
import { connection } from 'next/server';
import { Error as MongooseError } from 'mongoose';
import { hasLocale } from 'next-intl';
import { getLocale, getTranslations } from 'next-intl/server';
import type { Messages, NamespaceKeys, NestedKeyOf } from 'next-intl';
import { auth } from '@/auth';
import { redirect } from '@/i18n/navigation';
import { routing, type Locale } from '@/i18n/routing';
import { getFormattersFor } from './formatters';

// Server Side Utils

export type AuthQuery = { userId: string };

export type CurrentUser = { id: string; name?: string | null; email?: string | null; image?: string | null };

/**
 * Get the signed-in user for rendering, or redirect to the login page.
 * Private cache: kept per session in the browser (never on the server), so the session is read once per navigation
 * and prefetched pages can show the user's content instantly.
 * @returns {Promise<CurrentUser>}
 */
export async function getCurrentUser(): Promise<CurrentUser> {
  'use cache: private';
  const session = await auth();
  if (!session?.user?.id) return redirect({ href: '/login', locale: await getLocale() });
  const { id, name, email, image } = session.user;
  return { id, name, email, image };
}

/** Whether a visitor of a public page is signed in. Deduplicated per request. */
export const isSignedIn = cache(async () => {
  await connection(); // NextAuth uses crypto before reading the request; render at request time
  return !!(await auth())?.user?.id;
});

/**
 * Re-read the session inside a Server Action, so it authorizes itself instead of trusting a cached value.
 * Deduplicated per request.
 * @returns {Promise<{ authQuery: AuthQuery, session: Session }>}
 */
export const requireAuth = cache(async () => {
  const session = await auth();
  if (!session?.user?.id) return redirect({ href: '/login', locale: await getActionLocale() });
  const authQuery: AuthQuery = { userId: session.user.id };
  return { authQuery, session };
});

/**
 * Cache tags of the data of a user. Tagged by the user id only, never by personal data.
 */
export const USER_DATA_TAGS = {
  settings: (userId: string) => `settings:${userId}`,
  entries: (userId: string) => `entries:${userId}`,
  statements: (userId: string) => `statements:${userId}`,
} as const;

/**
 * Expire cached data of a user after a mutation in a Server Action, so the user sees their changes immediately
 * @param userId {string}
 * @param kinds {Array<keyof typeof USER_DATA_TAGS>}
 */
export function updateUserData(userId: string, ...kinds: (keyof typeof USER_DATA_TAGS)[]) {
  kinds.forEach((kind) => updateTag(USER_DATA_TAGS[kind](userId)));
}

export type ErrorKey = keyof Messages['Errors'];

/**
 * An error with a translatable message (a key of the "Errors" messages)
 */
export class AppError extends Error {
  constructor(
    public key: ErrorKey,
    public values?: Record<string, string | number>,
  ) {
    super(key);
  }
}

/**
 * The locale of the page a Server Action is called from. Server Actions can't read root params,
 * so it's taken from the header the next-intl proxy sets, or else the locale cookie.
 */
export async function getActionLocale(): Promise<Locale> {
  const fromHeader = (await headers()).get('X-NEXT-INTL-LOCALE');
  if (hasLocale(routing.locales, fromHeader)) return fromHeader;
  const fromCookie = (await cookies()).get('NEXT_LOCALE')?.value;
  return hasLocale(routing.locales, fromCookie) ? fromCookie : routing.defaultLocale;
}

/**
 * Translations for use in a Server Action
 */
export async function getActionTranslations<Namespace extends NamespaceKeys<Messages, NestedKeyOf<Messages>>>(
  namespace: Namespace,
) {
  return getTranslations({ locale: await getActionLocale(), namespace });
}

/**
 * Locale-aware formatters for Server Components
 */
export async function getFormatters() {
  return getFormattersFor((await getLocale()) as Locale);
}

/**
 * Get a translated, readable error message, combining all Mongoose validation errors.
 * Messages of models and AppErrors are keys of the "Errors" messages.
 * @param error {unknown}
 * @returns {Promise<string>}
 */
export async function getErrorMessage(error: unknown): Promise<string> {
  const t = await getActionTranslations('Errors');
  const translate = (message: string, values?: Record<string, string | number>) =>
    t.has(message as ErrorKey) ? t(message as ErrorKey, values) : message;

  if (error instanceof MongooseError.ValidationError) {
    return Object.values(error.errors)
      .map((err) =>
        err instanceof MongooseError.CastError
          ? t('invalidValue', { field: err.path })
          : translate(err.message, { value: String(err.value ?? '') }),
      )
      .join(', ');
  }
  if (error instanceof MongooseError.CastError) return t('invalidValue', { field: error.path });
  if (error instanceof AppError) return t(error.key, error.values);
  if (error instanceof Error) return translate(error.message);
  return t('somethingWentWrong');
}

/**
 * Serialize an object by parsing it to JSON and then back to an object
 */
export const serialize = <T>(obj: T): T => JSON.parse(JSON.stringify(obj));
