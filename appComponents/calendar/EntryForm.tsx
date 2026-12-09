'use client';

import { useActionState, useState } from 'react';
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
  formatCents,
  formatHours,
  parseDecimal,
  parseEuroToCents,
  parseHours,
} from '@/lib/commonUtils';
import { ENTRY_TYPES, HOURS_MODES } from '@/models/constants/entryTypes';
import type { DateKey, EntryData, EntryType, SettingsData } from '@/lib/types';

type HoursMode = (typeof HOURS_MODES)[keyof typeof HOURS_MODES];

type EntryFormProps = {
  date: DateKey;
  today: DateKey | null;
  settings: SettingsData;
  /** The entry to edit, or undefined to add a new one */
  entry?: EntryData;
  onSaved: () => void;
  onCancel: () => void;
};

function EntryForm({ date, today, settings, entry, onSaved, onCancel }: EntryFormProps) {
  const [state, formAction, isPending] = useActionState(saveEntry, null);
  useActionToast(state, onSaved);

  const [type, setType] = useState<EntryType>(entry?.type ?? ENTRY_TYPES.hours);
  const [hoursMode, setHoursMode] = useState<HoursMode>(entry?.startTime ? HOURS_MODES.times : HOURS_MODES.duration);
  const initialDuration = entry?.hours == null ? '' : formatHours(entry.hours);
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

  const isDraft = entry ? entry.status === 'planned' : today !== null && date > today;
  const canConfirm = entry?.status === 'planned' && today !== null && date <= today;
  const willConfirm = canConfirm && confirmDraft;
  const endRequired = !isDraft || willConfirm;
  const endTimeUnknown = type === ENTRY_TYPES.hours && hoursMode === HOURS_MODES.times && !endTime;
  const saveLabel = entry ? 'Save' : 'Add';
  const submitLabel = willConfirm ? 'Confirm entry' : isDraft ? `${saveLabel} draft` : saveLabel;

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

  const preview = calcEntryEarnings({
    type,
    hours: hoursMode === HOURS_MODES.times ? shiftHours : durationHours,
    hourlyRateCents: parseEuroToCents(hourlyRate),
    amountCents: parseEuroToCents(amount),
    cutPercent: parseDecimal(cutPercent),
  });

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {entry && <input type="hidden" name="id" value={entry.id} />}
      <input type="hidden" name="date" value={date} />
      <input type="hidden" name="timeZone" value={Intl.DateTimeFormat().resolvedOptions().timeZone} />
      <input type="hidden" name="type" value={type} />

      <Tabs value={type} onValueChange={(value) => setType(value as EntryType)}>
        <TabsList className="w-full">
          <TabsTrigger value={ENTRY_TYPES.hours}>
            <ClockIcon /> Hours
          </TabsTrigger>
          <TabsTrigger value={ENTRY_TYPES.treatment}>
            <ScissorsIcon /> Treatment
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {type === ENTRY_TYPES.hours ? (
        <>
          <input type="hidden" name="hoursMode" value={hoursMode} />
          <Tabs value={hoursMode} onValueChange={(value) => setHoursMode(value as HoursMode)}>
            <TabsList variant="line">
              <TabsTrigger value={HOURS_MODES.duration}>Duration</TabsTrigger>
              <TabsTrigger value={HOURS_MODES.times}>Start–end</TabsTrigger>
            </TabsList>
          </Tabs>

          {hoursMode === HOURS_MODES.duration ? (
            <FormField id="hours" label="Duration" hint="E.g. 6 hours and 30 minutes or 6:30" required>
              <input type="hidden" name="hours" value={unchangedDuration ? String(entry.hours) : duration} />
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
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <FormField id="startTime" label="Start" required>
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
              <FormField id="endTime" label={endRequired ? 'End' : 'End (optional)'} required={endRequired}>
                <Input
                  id="endTime"
                  name="endTime"
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  required={endRequired}
                />
              </FormField>
              {showBreak ? (
                <FormField id="breakMinutes" label="Break (minutes)" className="col-span-2">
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
                    <Button type="button" variant="ghost" size="icon" onClick={removeBreak} aria-label="Remove break">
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
                  <PlusIcon /> Add break
                </Button>
              )}
              <p className="col-span-2 -mt-1 text-xs text-muted-foreground">
                {isDraft && !endTime
                  ? willConfirm
                    ? 'Enter the actual end time to confirm this shift.'
                    : 'Leave the end time blank if it is not known yet.'
                  : shiftHours != null
                    ? `${formatHours(shiftHours)}${endTime <= startTime ? ', ends the next day' : ''}`
                    : startTime && endTime
                      ? 'The break is longer than the time worked'
                      : 'An end before the start means the next day'}
              </p>
            </div>
          )}

          <FormField id="hourlyRate" label="Hourly rate (€)" required>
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
          <FormField id="description" label="Description" hint="E.g. the dog's name or the treatment">
            <Input
              id="description"
              name="description"
              type="text"
              defaultValue={entry?.description ?? ''}
              placeholder="Bamboe – full trim"
            />
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField id="amount" label="Amount (€)" hint="What the customer paid" required>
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
            <FormField id="cutPercent" label="Your cut (%)" required>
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

      <FormField id="note" label="Note (optional)">
        <Textarea id="note" name="note" rows={2} defaultValue={entry?.note ?? ''} />
      </FormField>

      {isDraft && (
        <div className="space-y-1 rounded-lg border p-3 text-sm">
          {canConfirm && (
            <label className="flex items-center gap-2 font-medium">
              <input
                type="checkbox"
                name="confirmDraft"
                checked={confirmDraft}
                onChange={(event) => setConfirmDraft(event.target.checked)}
                className="size-4 accent-primary"
              />
              Mark as worked
            </label>
          )}
          <p className="text-muted-foreground">
            {canConfirm
              ? 'Adjust the details if needed, then confirm to include this entry in totals and reports.'
              : 'Draft entries stay out of totals and reports. You can confirm this entry on its scheduled day or later.'}
          </p>
        </div>
      )}

      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">
          {isDraft && endTimeUnknown ? (
            'Earnings TBD'
          ) : (
            <>
              {isDraft && !willConfirm ? 'Est.' : 'Earns'}{' '}
              <span className="font-semibold text-foreground">{formatCents(preview)}</span>
            </>
          )}
        </p>
        <div className="flex gap-2">
          <Button type="button" variant="ghost" onClick={onCancel} disabled={isPending}>
            Cancel
          </Button>
          <SubmitButton pending={isPending}>{submitLabel}</SubmitButton>
        </div>
      </div>
    </form>
  );
}

export default EntryForm;
