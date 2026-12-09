import 'server-only';
import { cacheLife, cacheTag } from 'next/cache';
import dbConnect from '../dbConnect';
import { ensureSettings, getCurrentUser, USER_DATA_TAGS } from '../serverUtils';
import type { SettingsData } from '../types';

async function getSettingsOfUser(userId: string): Promise<SettingsData> {
  'use cache';
  cacheTag(USER_DATA_TAGS.settings(userId));
  cacheLife('hours');
  await dbConnect();
  return ensureSettings({ userId });
}

/**
 * Get the settings of the current user
 */
export async function getSettings(): Promise<SettingsData> {
  const user = await getCurrentUser();
  return getSettingsOfUser(user.id);
}
