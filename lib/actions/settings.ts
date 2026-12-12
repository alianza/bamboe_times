'use server';

import dbConnect from '../dbConnect';
import { AppError, getActionTranslations, getErrorMessage, requireAuth, updateUserData } from '../serverUtils';
import { parseDecimal, parseEuroToCents } from '../commonUtils';
import { isNanoid } from '../employers';
import Settings from '@/models/Settings';
import Entry from '@/models/Entry';
import { SETTINGS_DEFAULTS } from '@/models/constants/settingsDefaults';
import { isThemeColor } from '@/models/constants/themeColors';
import type { ActionResult, ActionState, EmployerData } from '../types';

/**
 * Update the settings of the current user
 */
export async function updateSettings(_prevState: ActionState, formData: FormData): Promise<ActionResult> {
  const { connection } = await dbConnect();
  const { authQuery } = await requireAuth();

  try {
    const hourlyRate = formData.get('hourlyRate');
    const cutPercent = formData.get('defaultCutPercent');
    const hourlyRateCents = hourlyRate ? parseEuroToCents(hourlyRate) : SETTINGS_DEFAULTS.hourlyRateCents;
    const defaultCutPercent = cutPercent ? parseDecimal(cutPercent) : SETTINGS_DEFAULTS.defaultCutPercent;
    const themeColor = formData.get('themeColor')?.toString();
    if (hourlyRateCents == null) throw new AppError('hourlyRateInvalid');
    if (defaultCutPercent == null) throw new AppError('cutInvalid');
    if (!isThemeColor(themeColor)) throw new AppError('themeColorInvalid');

    const employerIds = formData.getAll('employerId').map((value) => value.toString());
    const employerNames = formData.getAll('employerName').map((value) => value.toString().trim());
    const employerPhones = formData.getAll('employerPhone').map((value) => value.toString().trim());
    if (employerIds.length !== employerNames.length || employerIds.length !== employerPhones.length) {
      throw new AppError('employersInvalid');
    }

    const employers: EmployerData[] = [];
    for (const [index, id] of employerIds.entries()) {
      const name = employerNames[index];
      const phone = employerPhones[index];
      if (!name) throw new AppError('employerNameRequired');
      if (!isNanoid(id)) throw new AppError('employersInvalid');
      if (employers.some((employer) => employer.id === id)) throw new AppError('employersInvalid');
      employers.push({ id, name, phone });
    }

    await connection.transaction(async (session) => {
      const current = await Settings.findOne(authQuery).session(session).lean();
      const currentEmployers = current?.employers ?? [];
      const removedEmployers = currentEmployers.filter(({ id }) => !employers.some((employer) => employer.id === id));
      for (const employer of removedEmployers) {
        const filter =
          employer.id === currentEmployers[0]?.id
            ? {
                ...authQuery,
                $or: [{ employerId: employer.id }, { employerId: null }, { employerId: { $exists: false } }],
              }
            : { ...authQuery, employerId: employer.id };
        if (await Entry.exists(filter).session(session)) throw new AppError('employerInUse');
      }

      await Settings.findOneAndUpdate(
        authQuery,
        {
          $set: {
            displayName: formData.get('displayName')?.toString() ?? SETTINGS_DEFAULTS.displayName,
            hourlyRateCents,
            defaultCutPercent,
            employers,
            weekStartsOn: Number(formData.get('weekStartsOn') ?? SETTINGS_DEFAULTS.weekStartsOn),
            reportInterval: formData.get('reportInterval')?.toString() || SETTINGS_DEFAULTS.reportInterval,
            themeColor,
            ...authQuery,
          },
          $inc: { __v: 1 },
        },
        { upsert: true, runValidators: true, session },
      );
    });

    updateUserData(authQuery.userId, 'settings');
    const t = await getActionTranslations('Actions');
    return { success: true, message: t('settingsSaved') };
  } catch (error) {
    console.error(error);
    return { success: false, error: await getErrorMessage(error) };
  }
}
