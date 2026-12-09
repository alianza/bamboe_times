'use client';

import { useActionState, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import FormField from '@/appComponents/common/FormField';
import SubmitButton from '@/appComponents/common/SubmitButton';
import { useActionToast } from '@/lib/customHooks';
import { updateSettings } from '@/lib/actions/settings';
import { centsToInput } from '@/lib/commonUtils';
import { useFormatters } from '@/lib/formatters';
import { REPORT_INTERVALS_ENUM } from '@/models/constants/reportIntervals';
import { THEME_COLOR_OPTIONS } from '@/models/constants/themeColors';
import type { SettingsData } from '@/lib/types';

function SettingsForm({ settings }: { settings: SettingsData }) {
  const [state, formAction, isPending] = useActionState(updateSettings, null);
  useActionToast(state);
  const t = useTranslations('Settings.form');
  const tCommon = useTranslations('Common');
  const f = useFormatters();
  // 2024-01-01 is a Monday, 2024-01-07 a Sunday
  const weekStartItems = [
    { value: '1', label: f.date(new Date(2024, 0, 1), 'EEEE') },
    { value: '0', label: f.date(new Date(2024, 0, 7), 'EEEE') },
  ];
  const reportIntervalItems = REPORT_INTERVALS_ENUM.map((value) => ({
    value,
    label: tCommon(`reportInterval.${value}`),
  }));
  const themeColorItems = THEME_COLOR_OPTIONS.map(({ value }) => ({ value, label: tCommon(`themeColor.${value}`) }));
  // Controlled: saving re-renders with new settings, and Base UI doesn't allow a changing defaultValue
  const [reportInterval, setReportInterval] = useState(settings.reportInterval);
  const [weekStartsOn, setWeekStartsOn] = useState(String(settings.weekStartsOn));
  const [themeColor, setThemeColor] = useState(settings.themeColor);

  return (
    <form action={formAction} className="flex flex-col gap-6">
      <fieldset className="flex flex-col gap-4">
        <legend className="mb-2 text-sm font-semibold">{t('earnings')}</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id="hourlyRate" label={t('hourlyRate')} hint={t('hourlyRateHint')}>
            <Input
              id="hourlyRate"
              name="hourlyRate"
              type="text"
              inputMode="decimal"
              defaultValue={centsToInput(settings.hourlyRateCents)}
              placeholder="15,50"
            />
          </FormField>
          <FormField id="defaultCutPercent" label={t('defaultCut')} hint={t('defaultCutHint')}>
            <Input
              id="defaultCutPercent"
              name="defaultCutPercent"
              type="number"
              min={0}
              max={100}
              step={1}
              defaultValue={settings.defaultCutPercent}
              placeholder="50"
            />
          </FormField>
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-4">
        <legend className="mb-2 text-sm font-semibold">{t('reports')}</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id="displayName" label={t('displayName')} hint={t('displayNameHint')}>
            <Input
              id="displayName"
              name="displayName"
              type="text"
              defaultValue={settings.displayName}
              autoComplete="name"
            />
          </FormField>
          <FormField id="employerName" label={t('employerName')}>
            <Input id="employerName" name="employerName" type="text" defaultValue={settings.employerName} />
          </FormField>
          <FormField id="employerPhone" label={t('employerPhone')} hint={t('employerPhoneHint')}>
            <Input
              id="employerPhone"
              name="employerPhone"
              type="tel"
              inputMode="tel"
              defaultValue={settings.employerPhone}
            />
          </FormField>
          <FormField id="reportInterval" label={t('reportInterval')} hint={t('reportIntervalHint')}>
            <Select
              name="reportInterval"
              items={reportIntervalItems}
              value={reportInterval}
              onValueChange={(value) => value && setReportInterval(value)}
            >
              <SelectTrigger id="reportInterval" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {reportIntervalItems.map(({ value, label }) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>
          <FormField id="weekStartsOn" label={t('weekStartsOn')}>
            <Select
              name="weekStartsOn"
              items={weekStartItems}
              value={weekStartsOn}
              onValueChange={(value) => value && setWeekStartsOn(value)}
            >
              <SelectTrigger id="weekStartsOn" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {weekStartItems.map(({ value, label }) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-4">
        <legend className="mb-2 text-sm font-semibold">{t('appearance')}</legend>
        <FormField id="themeColor" label={t('themeColor')} hint={t('themeColorHint')}>
          <Select
            name="themeColor"
            items={themeColorItems}
            value={themeColor}
            onValueChange={(value) => value && setThemeColor(value)}
          >
            <SelectTrigger id="themeColor" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {THEME_COLOR_OPTIONS.map(({ value, swatch }) => (
                <SelectItem key={value} value={value}>
                  <span
                    aria-hidden="true"
                    className="size-3 shrink-0 rounded-full"
                    style={{ backgroundColor: swatch }}
                  />
                  {tCommon(`themeColor.${value}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FormField>
      </fieldset>

      <SubmitButton pending={isPending} className="self-start">
        {t('save')}
      </SubmitButton>
    </form>
  );
}

export default SettingsForm;
