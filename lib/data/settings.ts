import 'server-only';
import { cacheLife, cacheTag } from 'next/cache';
import dbConnect from '../dbConnect';
import { getCurrentUser, USER_DATA_TAGS } from '../serverUtils';
import Settings from '@/models/Settings';
import { SETTINGS_DEFAULTS } from '@/models/constants/settingsDefaults';
import { isThemeColor } from '@/models/constants/themeColors';
import type { SettingsData } from '../types';

async function getSettingsOfUser(userId: string): Promise<SettingsData> {
  'use cache';
  cacheTag(USER_DATA_TAGS.settings(userId));
  cacheLife('hours');
  await dbConnect();
  const settings = await Settings.findOne({ userId }).lean();
  if (!settings) return SETTINGS_DEFAULTS;

  return {
    displayName: settings.displayName ?? SETTINGS_DEFAULTS.displayName,
    hourlyRateCents: settings.hourlyRateCents ?? SETTINGS_DEFAULTS.hourlyRateCents,
    defaultCutPercent: settings.defaultCutPercent ?? SETTINGS_DEFAULTS.defaultCutPercent,
    employerName: settings.employerName ?? SETTINGS_DEFAULTS.employerName,
    employerPhone: settings.employerPhone ?? SETTINGS_DEFAULTS.employerPhone,
    weekStartsOn: settings.weekStartsOn ?? SETTINGS_DEFAULTS.weekStartsOn,
    reportInterval: settings.reportInterval ?? SETTINGS_DEFAULTS.reportInterval,
    themeColor: isThemeColor(settings.themeColor) ? settings.themeColor : SETTINGS_DEFAULTS.themeColor,
  };
}

/**
 * Get the settings of the current user
 */
export async function getSettings(): Promise<SettingsData> {
  const user = await getCurrentUser();
  return getSettingsOfUser(user.id);
}
