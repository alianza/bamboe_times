'use client';

import { useActionState, useState } from 'react';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import FormField from '@/appComponents/common/FormField';
import SubmitButton from '@/appComponents/common/SubmitButton';
import { useActionToast } from '@/lib/customHooks';
import { updateSettings } from '@/lib/actions/settings';
import { centsToInput } from '@/lib/commonUtils';
import { REPORT_INTERVAL_LABELS, REPORT_INTERVALS_ENUM } from '@/models/constants/reportIntervals';
import { THEME_COLOR_OPTIONS } from '@/models/constants/themeColors';
import type { SettingsData } from '@/lib/types';

const WEEK_START_ITEMS = [
  { value: '1', label: 'Monday' },
  { value: '0', label: 'Sunday' },
];

const REPORT_INTERVAL_ITEMS = REPORT_INTERVALS_ENUM.map((value) => ({ value, label: REPORT_INTERVAL_LABELS[value] }));

const THEME_COLOR_ITEMS = THEME_COLOR_OPTIONS.map(({ value, label }) => ({ value, label }));

function SettingsForm({ settings }: { settings: SettingsData }) {
  const [state, formAction, isPending] = useActionState(updateSettings, null);
  useActionToast(state);
  // Controlled: saving re-renders with new settings, and Base UI doesn't allow a changing defaultValue
  const [reportInterval, setReportInterval] = useState(settings.reportInterval);
  const [weekStartsOn, setWeekStartsOn] = useState(String(settings.weekStartsOn));
  const [themeColor, setThemeColor] = useState(settings.themeColor);

  return (
    <form action={formAction} className="flex flex-col gap-6">
      <fieldset className="flex flex-col gap-4">
        <legend className="mb-2 text-sm font-semibold">Earnings</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id="hourlyRate" label="Hourly rate (€)" hint="Used for new hour entries">
            <Input
              id="hourlyRate"
              name="hourlyRate"
              type="text"
              inputMode="decimal"
              defaultValue={centsToInput(settings.hourlyRateCents)}
              placeholder="15,50"
            />
          </FormField>
          <FormField id="defaultCutPercent" label="Default cut (%)" hint="Your share of the treatment amount">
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
        <legend className="mb-2 text-sm font-semibold">Reports</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id="displayName" label="Your name" hint="Shown in the reports you send">
            <Input
              id="displayName"
              name="displayName"
              type="text"
              defaultValue={settings.displayName}
              autoComplete="name"
            />
          </FormField>
          <FormField id="employerName" label="Employer name">
            <Input id="employerName" name="employerName" type="text" defaultValue={settings.employerName} />
          </FormField>
          <FormField id="employerPhone" label="Employer WhatsApp number" hint="E.g. 06 12345678 or +31 6 12345678">
            <Input
              id="employerPhone"
              name="employerPhone"
              type="tel"
              inputMode="tel"
              defaultValue={settings.employerPhone}
            />
          </FormField>
          <FormField id="reportInterval" label="Report period" hint="How often you send a report and ask to be paid">
            <Select
              name="reportInterval"
              items={REPORT_INTERVAL_ITEMS}
              value={reportInterval}
              onValueChange={(value) => value && setReportInterval(value)}
            >
              <SelectTrigger id="reportInterval" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {REPORT_INTERVAL_ITEMS.map(({ value, label }) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>
          <FormField id="weekStartsOn" label="Week starts on">
            <Select
              name="weekStartsOn"
              items={WEEK_START_ITEMS}
              value={weekStartsOn}
              onValueChange={(value) => value && setWeekStartsOn(value)}
            >
              <SelectTrigger id="weekStartsOn" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {WEEK_START_ITEMS.map(({ value, label }) => (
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
        <legend className="mb-2 text-sm font-semibold">Appearance</legend>
        <FormField id="themeColor" label="Main theme color" hint="Changes buttons and other primary accents">
          <Select
            name="themeColor"
            items={THEME_COLOR_ITEMS}
            value={themeColor}
            onValueChange={(value) => value && setThemeColor(value)}
          >
            <SelectTrigger id="themeColor" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {THEME_COLOR_OPTIONS.map(({ value, label, swatch }) => (
                <SelectItem key={value} value={value}>
                  <span aria-hidden="true" className="size-3 shrink-0 rounded-full" style={{ backgroundColor: swatch }} />
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FormField>
      </fieldset>

      <SubmitButton pending={isPending} className="self-start">
        Save settings
      </SubmitButton>
    </form>
  );
}

export default SettingsForm;
