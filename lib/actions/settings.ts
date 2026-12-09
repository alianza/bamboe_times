'use server';

import dbConnect from '../dbConnect';
import { getErrorMessage, requireAuth, updateUserData } from '../serverUtils';
import { parseDecimal, parseEuroToCents } from '../commonUtils';
import Settings from '@/models/Settings';
import { REPORT_INTERVALS } from '@/models/constants/reportIntervals';
import { isThemeColor } from '@/models/constants/themeColors';
import type { ActionResult, ActionState } from '../types';

/**
 * Update the settings of the current user
 */
export async function updateSettings(_prevState: ActionState, formData: FormData): Promise<ActionResult> {
  await dbConnect();
  const { authQuery } = await requireAuth();

  try {
    const hourlyRateCents = parseEuroToCents(formData.get('hourlyRate') || '0');
    const defaultCutPercent = parseDecimal(formData.get('defaultCutPercent') || '0');
    const themeColor = formData.get('themeColor')?.toString();
    if (hourlyRateCents == null) throw new Error('Please enter a valid hourly rate, e.g. 15,50');
    if (defaultCutPercent == null) throw new Error('Please enter a valid cut percentage, e.g. 50');
    if (!isThemeColor(themeColor)) throw new Error('Please select a valid theme color');

    await Settings.findOneAndUpdate(
      authQuery,
      {
        displayName: formData.get('displayName')?.toString() ?? '',
        hourlyRateCents,
        defaultCutPercent,
        employerName: formData.get('employerName')?.toString() ?? '',
        employerPhone: formData.get('employerPhone')?.toString() ?? '',
        weekStartsOn: Number(formData.get('weekStartsOn') ?? 1),
        reportInterval: formData.get('reportInterval')?.toString() || REPORT_INTERVALS.weekly,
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
