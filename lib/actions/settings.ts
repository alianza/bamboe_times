'use server';

import dbConnect from '../dbConnect';
import { getErrorMessage, requireAuth, updateUserData } from '../serverUtils';
import { parseDecimal, parseEuroToCents } from '../commonUtils';
import Settings from '@/models/Settings';
import { SETTINGS_DEFAULTS } from '@/models/constants/settingsDefaults';
import { isThemeColor } from '@/models/constants/themeColors';
import type { ActionResult, ActionState } from '../types';

/**
 * Update the settings of the current user
 */
export async function updateSettings(_prevState: ActionState, formData: FormData): Promise<ActionResult> {
  await dbConnect();
  const { authQuery } = await requireAuth();

  try {
    const hourlyRate = formData.get('hourlyRate');
    const cutPercent = formData.get('defaultCutPercent');
    const hourlyRateCents = hourlyRate ? parseEuroToCents(hourlyRate) : SETTINGS_DEFAULTS.hourlyRateCents;
    const defaultCutPercent = cutPercent ? parseDecimal(cutPercent) : SETTINGS_DEFAULTS.defaultCutPercent;
    const themeColor = formData.get('themeColor')?.toString();
    if (hourlyRateCents == null) throw new Error('Please enter a valid hourly rate, e.g. 15,50');
    if (defaultCutPercent == null) throw new Error('Please enter a valid cut percentage, e.g. 50');
    if (!isThemeColor(themeColor)) throw new Error('Please select a valid theme color');

    await Settings.findOneAndUpdate(
      authQuery,
      {
        displayName: formData.get('displayName')?.toString() ?? SETTINGS_DEFAULTS.displayName,
        hourlyRateCents,
        defaultCutPercent,
        employerName: formData.get('employerName')?.toString() ?? SETTINGS_DEFAULTS.employerName,
        employerPhone: formData.get('employerPhone')?.toString() ?? SETTINGS_DEFAULTS.employerPhone,
        weekStartsOn: Number(formData.get('weekStartsOn') ?? SETTINGS_DEFAULTS.weekStartsOn),
        reportInterval: formData.get('reportInterval')?.toString() || SETTINGS_DEFAULTS.reportInterval,
        themeColor,
        ...authQuery,
      },
      { upsert: true, runValidators: true },
    );

    updateUserData(authQuery.userId, 'settings');
    return { success: true, message: 'Settings saved' };
  } catch (error) {
    console.error(error);
    return { success: false, error: getErrorMessage(error) };
  }
}
