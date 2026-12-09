'use client';

import { useActionState, useState } from 'react';
import { useTranslations } from 'next-intl';
import { ClockIcon, PlusIcon, ScissorsIcon, XIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import FormField from '@/appComponents/common/FormField';
import SubmitButton from '@/appComponents/common/SubmitButton';
import { useActionToast } from '@/lib/customHooks';
import { saveEntry } from '@/lib/actions/entries';
import {
  calcEntryEarnings,
  calcShiftHours,
  centsToInput,
  parseDecimal,
  parseEuroToCents,
  parseHours,
} from '@/lib/commonUtils';
import { useFormatters } from '@/lib/formatters';
import { ENTRY_TYPES, HOURS_MODES } from '@/models/constants/entryTypes';
import type { DateKey, EntryData, EntryType, SettingsData } from '@/lib/types';

type HoursMode = (typeof HOURS_MODES)[keyof typeof HOURS_MODES];

type EntryFormProps = {
  date: DateKey;
  settings: SettingsData;
  /** The entry to edit, or undefined to add a new one */
  entry?: EntryData;
  onSaved: () => void;
  onCancel: () => void;
};

function EntryForm({ date, settings, entry, onSaved, onCancel }: EntryFormProps) {
  const t = useTranslations('Calendar.entryForm');
  const f = useFormatters();
  const [state, formAction, isPending] = useActionState(saveEntry, null);
  useActionToast(state, onSaved);

  const [type, setType] = useState<EntryType>(entry?.type ?? ENTRY_TYPES.hours);
  const [hoursMode, setHoursMode] = useState<HoursMode>(entry?.startTime ? HOURS_MODES.times : HOURS_MODES.duration);
  const [hours, setHours] = useState(entry?.hours != null ? String(entry.hours) : '');
  const [startTime, setStartTime] = useState(entry?.startTime ?? '');
  const [endTime, setEndTime] = useState(entry?.endTime ?? '');
  const [breakMinutes, setBreakMinutes] = useState(entry?.breakMinutes ? String(entry.breakMinutes) : '');
  const [showBreak, setShowBreak] = useState(!!entry?.breakMinutes);
  // Only focus the break field when the user adds it, not when an entry with a break is opened
  const [breakAdded, setBreakAdded] = useState(false);
  const [hourlyRate, setHourlyRate] = useState(centsToInput(entry?.hourlyRateCents ?? settings.hourlyRateCents));
  const [amount, setAmount] = useState(centsToInput(entry?.amountCents));
  const [cutPercent, setCutPercent] = useState(String(entry?.cutPercent ?? settings.defaultCutPercent));

  const shiftHours =
    startTime && endTime ? calcShiftHours(startTime, endTime, breakMinutes ? Number(breakMinutes) : 0) : null;

  const addBreak = () => {
    setShowBreak(true);
    setBreakAdded(true);
  };

  const removeBreak = () => {
    setShowBreak(false);
    setBreakMinutes('');
  };

  const preview = calcEntryEarnings({
    type,
    hours: hoursMode === HOURS_MODES.times ? shiftHours : parseHours(hours),
    hourlyRateCents: parseEuroToCents(hourlyRate),
    amountCents: parseEuroToCents(amount),
    cutPercent: parseDecimal(cutPercent),
  });

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {entry && <input type="hidden" name="id" value={entry.id} />}
      <input type="hidden" name="date" value={date} />
      <input type="hidden" name="type" value={type} />

      <Tabs value={type} onValueChange={(value) => setType(value as EntryType)}>
        <TabsList className="w-full">
          <TabsTrigger value={ENTRY_TYPES.hours}>
            <ClockIcon /> {t('hours')}
          </TabsTrigger>
          <TabsTrigger value={ENTRY_TYPES.treatment}>
            <ScissorsIcon /> {t('treatment')}
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {type === ENTRY_TYPES.hours ? (
        <>
          <input type="hidden" name="hoursMode" value={hoursMode} />
          <Tabs value={hoursMode} onValueChange={(value) => setHoursMode(value as HoursMode)}>
            <TabsList variant="line">
              <TabsTrigger value={HOURS_MODES.duration}>{t('duration')}</TabsTrigger>
              <TabsTrigger value={HOURS_MODES.times}>{t('startEnd')}</TabsTrigger>
            </TabsList>
          </Tabs>

          {hoursMode === HOURS_MODES.duration ? (
            <FormField id="hours" label={t('hours')} hint={t('hoursHint')} required>
              <Input
                id="hours"
                name="hours"
                type="text"
                value={hours}
                onChange={(e) => setHours(e.target.value)}
                autoComplete="off"
                autoFocus
                required
              />
            </FormField>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <FormField id="startTime" label={t('start')} required>
                <Input
                  id="startTime"
                  name="startTime"
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  autoFocus
                  required
                />
              </FormField>
              <FormField id="endTime" label={t('end')} required>
                <Input
                  id="endTime"
                  name="endTime"
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  required
                />
              </FormField>
              {showBreak ? (
                <FormField id="breakMinutes" label={t('breakMinutes')} className="col-span-2">
                  <div className="flex gap-2">
                    <Input
                      id="breakMinutes"
                      name="breakMinutes"
                      type="number"
                      min={0}
                      step={1}
                      value={breakMinutes}
                      onChange={(e) => setBreakMinutes(e.target.value)}
                      placeholder="30"
                      autoFocus={breakAdded}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={removeBreak}
                      aria-label={t('removeBreak')}
                    >
                      <XIcon />
                    </Button>
                  </div>
                </FormField>
              ) : (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="col-span-2 justify-self-start"
                  onClick={addBreak}
                >
                  <PlusIcon /> {t('addBreak')}
                </Button>
              )}
              <p className="col-span-2 -mt-1 text-xs text-muted-foreground">
                {shiftHours != null
                  ? startTime && endTime && endTime <= startTime
                    ? t('shiftDurationNextDay', { duration: f.shiftDuration(shiftHours) })
                    : f.shiftDuration(shiftHours)
                  : startTime && endTime
                    ? t('breakTooLong')
                    : t('endBeforeStartHint')}
              </p>
            </div>
          )}

          <FormField id="hourlyRate" label={t('hourlyRate')} required>
            <Input
              id="hourlyRate"
              name="hourlyRate"
              type="text"
              inputMode="decimal"
              value={hourlyRate}
              onChange={(e) => setHourlyRate(e.target.value)}
              required
            />
          </FormField>
        </>
      ) : (
        <>
          <FormField id="description" label={t('description')} hint={t('descriptionHint')}>
            <Input
              id="description"
              name="description"
              type="text"
              defaultValue={entry?.description ?? ''}
              placeholder={t('descriptionPlaceholder')}
            />
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField id="amount" label={t('amount')} hint={t('amountHint')} required>
              <Input
                id="amount"
                name="amount"
                type="text"
                inputMode="decimal"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                autoFocus
                required
              />
            </FormField>
            <FormField id="cutPercent" label={t('cutPercent')} required>
              <Input
                id="cutPercent"
                name="cutPercent"
                type="number"
                min={0}
                max={100}
                step={1}
                value={cutPercent}
                onChange={(e) => setCutPercent(e.target.value)}
                required
              />
            </FormField>
          </div>
        </>
      )}

      <FormField id="note" label={t('note')}>
        <Textarea id="note" name="note" rows={2} defaultValue={entry?.note ?? ''} />
      </FormField>

      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">
          {t.rich('earns', {
            amount: f.cents(preview),
            b: (chunks) => <span className="font-semibold text-foreground">{chunks}</span>,
          })}
        </p>
        <div className="flex gap-2">
          <Button type="button" variant="ghost" onClick={onCancel} disabled={isPending}>
            {t('cancel')}
          </Button>
          <SubmitButton pending={isPending}>{entry ? t('save') : t('add')}</SubmitButton>
        </div>
      </div>
    </form>
  );
}

export default EntryForm;
