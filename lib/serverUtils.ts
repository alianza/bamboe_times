import 'server-only';
import { cache } from 'react';
import { redirect } from 'next/navigation';
import { updateTag } from 'next/cache';
import { Error as MongooseError } from 'mongoose';
import { auth } from '@/auth';
import Settings from '@/models/Settings';
import { REPORT_INTERVALS } from '@/models/constants/reportIntervals';
import { isThemeColor, THEME_COLORS } from '@/models/constants/themeColors';
import type { SettingsData } from './types';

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
  if (!session?.user?.id) redirect('/login');
  const { id, name, email, image } = session.user;
  return { id, name, email, image };
}

/**
 * Re-read the session inside a Server Action, so it authorizes itself instead of trusting a cached value.
 * Deduplicated per request.
 * @returns {Promise<{ authQuery: AuthQuery, session: Session }>}
 */
export const requireAuth = cache(async () => {
  const session = await auth();
  if (!session?.user?.id) redirect('/login');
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

/**
 * Gets the settings of a user or creates them if they don't exist yet
 * @param authQuery {AuthQuery}
 * @returns {Promise<SettingsData>}
 */
export async function ensureSettings(authQuery: AuthQuery): Promise<SettingsData> {
  const settings = await Settings.findOneAndUpdate(
    authQuery,
    { $setOnInsert: authQuery },
    { returnDocument: 'after', upsert: true, setDefaultsOnInsert: true },
  ).lean();

  return {
    displayName: settings.displayName,
    hourlyRateCents: settings.hourlyRateCents,
    defaultCutPercent: settings.defaultCutPercent,
    employerName: settings.employerName,
    employerPhone: settings.employerPhone,
    weekStartsOn: settings.weekStartsOn,
    reportInterval: settings.reportInterval ?? REPORT_INTERVALS.weekly,
    themeColor: isThemeColor(settings.themeColor) ? settings.themeColor : THEME_COLORS.teal,
  };
}

/**
 * Get a readable error message, combining all Mongoose validation errors
 * @param error {unknown}
 * @returns {string}
 */
export function getErrorMessage(error: unknown): string {
  if (error instanceof MongooseError.ValidationError) {
    return Object.values(error.errors)
      .map(({ message }) => message)
      .join(', ');
  }
  if (error instanceof MongooseError.CastError) return `Invalid value for ${error.path}`;
  if (error instanceof Error) return error.message;
  return 'Something went wrong';
}

/**
 * Serialize an object by parsing it to JSON and then back to an object
 */
export const serialize = <T>(obj: T): T => JSON.parse(JSON.stringify(obj));
