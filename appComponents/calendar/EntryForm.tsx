'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { ClockIcon, PlusIcon, ScissorsIcon, XIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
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
import { saveLastEmployerPreference } from '@/lib/employerPreference';
import { ENTRY_TYPES, HOURS_MODES } from '@/models/constants/entryTypes';
import type { DateKey, EntryData, EntryType, SettingsData } from '@/lib/types';

type HoursMode = (typeof HOURS_MODES)[keyof typeof HOURS_MODES];

type EntryFormProps = {
  date: DateKey;
  today: DateKey | null;
  settings: SettingsData;
  defaultEmployerId: string | null;
  /** The entry to edit, or undefined to add a new one */
  entry?: EntryData;
  onSaved: (employerId?: string | null) => void;
  onCancel: () => void;
};

function EntryForm({ date, today, settings, defaultEmployerId, entry, onSaved, onCancel }: EntryFormProps) {
  const t = useTranslations('Calendar.entryForm');
  const f = useFormatters();
  const [state, formAction, isPending] = useActionState(saveEntry, null);
  useActionToast(state, (data) => {
    if (data?.employerId) saveLastEmployerPreference(data.employerId);
    onSaved(data?.employerId);
  });

  const [type, setType] = useState<EntryType>(entry?.type ?? ENTRY_TYPES.hours);
  const [hoursMode, setHoursMode] = useState<HoursMode>(entry?.startTime ? HOURS_MODES.times : HOURS_MODES.duration);
  const initialDuration = entry?.hours == null ? '' : f.number(entry.hours);
  const [duration, setDuration] = useState(initialDuration);
  const [startTime, setStartTime] = useState(entry?.startTime ?? '');
  const [endTime, setEndTime] = useState(entry?.endTime ?? '');
  const [breakMinutes, setBreakMinutes] = useState(entry?.breakMinutes ? String(entry.breakMinutes) : '');
  const [showBreak, setShowBreak] = useState(!!entry?.breakMinutes);
  // Only focus the break field when the user adds it, not when an entry with a break is opened
  const [breakAdded, setBreakAdded] = useState(false);
  const [hourlyRate, setHourlyRate] = useState(centsToInput(entry?.hourlyRateCents ?? settings.hourlyRateCents));
  const [amount, setAmount] = useState(centsToInput(entry?.amountCents));
  const [cutPercent, setCutPercent] = useState(String(entry?.cutPercent ?? settings.defaultCutPercent));
  const [confirmDraft, setConfirmDraft] = useState(false);
  const [markWorkedPromptOpen, setMarkWorkedPromptOpen] = useState(false);
  const [submitAfterPrompt, setSubmitAfterPrompt] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const skipMarkWorkedPromptRef = useRef(false);
  const [employerId, setEmployerId] = useState(
    entry?.employerId ?? defaultEmployerId ?? settings.employers[0]?.id ?? '',
  );
  const entryEmployer =
    settings.employers.find(({ id }) => id === entry?.employerId) ??
    (entry?.employerId == null ? settings.employers[0] : undefined);

  const isDraft = entry ? entry.status === 'planned' : today !== null && date > today;
  const canConfirm = entry?.status === 'planned' && today !== null && date <= today;
  const willConfirm = canConfirm && confirmDraft;
  const endRequired = !isDraft || willConfirm;
  const wasOpenShiftDraft = entry?.status === 'planned' && entry.type === ENTRY_TYPES.hours && !entry.endTime;
  const saveLabel = entry ? t('save') : t('add');
  const submitLabel = willConfirm ? t('confirmEntry') : isDraft ? t(entry ? 'saveDraft' : 'addDraft') : saveLabel;

  const shiftHours =
    startTime && endTime ? calcShiftHours(startTime, endTime, breakMinutes ? Number(breakMinutes) : 0) : null;
  // Keep the exact saved hours when editing a legacy duration with sub-minute precision.
  const unchangedDuration = entry?.hours != null && duration === initialDuration;
  const durationHours = unchangedDuration ? entry.hours : parseHours(duration);

  const addBreak = () => {
    setShowBreak(true);
    setBreakAdded(true);
  };

  const removeBreak = () => {
    setShowBreak(false);
    setBreakMinutes('');
  };

  const handleEndTimeChange = (value: string) => {
    if (!value) setConfirmDraft(false);
    setEndTime(value);
  };

  useEffect(() => {
    if (!submitAfterPrompt || !confirmDraft) return;
    skipMarkWorkedPromptRef.current = true;
    formRef.current?.requestSubmit();
  }, [confirmDraft, submitAfterPrompt]);

  const submitDraft = () => {
    skipMarkWorkedPromptRef.current = true;
    formRef.current?.requestSubmit();
  };

  const preview = calcEntryEarnings({
    type,
    hours: hoursMode === HOURS_MODES.times ? shiftHours : durationHours,
    hourlyRateCents: parseEuroToCents(hourlyRate),
    amountCents: parseEuroToCents(amount),
    cutPercent: parseDecimal(cutPercent),
  });

  return (
    <form
      ref={formRef}
      action={formAction}
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        if (skipMarkWorkedPromptRef.current) {
          skipMarkWorkedPromptRef.current = false;
          setSubmitAfterPrompt(false);
          return;
        }
        if (
          canConfirm &&
          wasOpenShiftDraft &&
          type === ENTRY_TYPES.hours &&
          hoursMode === HOURS_MODES.times &&
          endTime &&
          !confirmDraft
        ) {
          event.preventDefault();
          setMarkWorkedPromptOpen(true);
        }
      }}
    >
      {entry && <input type="hidden" name="id" value={entry.id} />}
      <input type="hidden" name="date" value={date} />
      <input type="hidden" name="timeZone" value={Intl.DateTimeFormat().resolvedOptions().timeZone} />
      <input type="hidden" name="type" value={type} />
      {!entry && employerId && <input type="hidden" name="employerId" value={employerId} />}

      {settings.employers.length > 0 && (
        <FormField id="employerId" label={t('employer')}>
          {entry ? (
            <Input id="employerId" value={entryEmployer?.name ?? ''} readOnly />
          ) : (
            <Select
              items={settings.employers.map(({ id, name }) => ({ value: id, label: name }))}
              value={employerId}
              onValueChange={(value) => value && setEmployerId(value)}
            >
              <SelectTrigger id="employerId" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {settings.employers.map(({ id, name }) => (
                  <SelectItem key={id} value={id}>
                    {name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </FormField>
      )}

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
            <>
              <input type="hidden" name="hours" value={unchangedDuration ? String(entry?.hours) : duration} />
              <FormField id="hours" label={t('duration')} hint={t('hoursHint')} required>
                <Input
                  id="hours"
                  type="text"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  autoComplete="off"
                  autoFocus
                  required
                />
              </FormField>
            </>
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
              <FormField id="endTime" label={endRequired ? t('end') : t('endOptional')} required={endRequired}>
                <Input
                  id="endTime"
                  name="endTime"
                  type="time"
                  value={endTime}
                  onChange={(e) => handleEndTimeChange(e.target.value)}
                  required={endRequired}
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
                  : startTime && !endTime && isDraft
                    ? t('endTimeUnknownHint')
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

      {isDraft && (
        <div
          className={`space-y-1 rounded-lg border p-3 text-sm ${canConfirm ? 'border-primary/50 bg-primary/5' : ''}`}
        >
          {canConfirm && (
            <label className="flex cursor-pointer items-center gap-3 font-semibold text-foreground">
              <input
                type="checkbox"
                name="confirmDraft"
                checked={confirmDraft}
                onChange={(event) => setConfirmDraft(event.target.checked)}
                className="size-5 accent-primary"
              />
              {t('markAsWorked')}
            </label>
          )}
          <p className="text-muted-foreground">{canConfirm ? t('confirmDraftHint') : t('draftHint')}</p>
        </div>
      )}

      <AlertDialog open={markWorkedPromptOpen} onOpenChange={setMarkWorkedPromptOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('markWorkedPromptTitle')}</AlertDialogTitle>
            <AlertDialogDescription>{t('markWorkedPromptDescription')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={submitDraft}>{t('keepDraft')}</AlertDialogCancel>
            <Button
              type="button"
              onClick={() => {
                setConfirmDraft(true);
                setSubmitAfterPrompt(true);
                setMarkWorkedPromptOpen(false);
              }}
            >
              {t('markAsWorked')}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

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
          <SubmitButton pending={isPending}>{submitLabel}</SubmitButton>
        </div>
      </div>
    </form>
  );
}

export default EntryForm;
