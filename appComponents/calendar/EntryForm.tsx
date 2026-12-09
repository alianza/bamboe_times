'use client';

import { useActionState, useState } from 'react';
import { ClockIcon, ScissorsIcon } from 'lucide-react';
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
  centsToInput,
  formatCents,
  parseDecimal,
  parseEuroToCents,
  parseHours,
} from '@/lib/commonUtils';
import { ENTRY_TYPES } from '@/models/constants/entryTypes';
import type { DateKey, EntryData, EntryType, SettingsData } from '@/lib/types';

type EntryFormProps = {
  date: DateKey;
  settings: SettingsData;
  /** The entry to edit, or undefined to add a new one */
  entry?: EntryData;
  onSaved: () => void;
  onCancel: () => void;
};

function EntryForm({ date, settings, entry, onSaved, onCancel }: EntryFormProps) {
  const [state, formAction, isPending] = useActionState(saveEntry, null);
  useActionToast(state, onSaved);

  const [type, setType] = useState<EntryType>(entry?.type ?? ENTRY_TYPES.hours);
  const [hours, setHours] = useState(entry?.hours != null ? String(Math.round(entry.hours * 100) / 100) : '');
  const [hourlyRate, setHourlyRate] = useState(centsToInput(entry?.hourlyRateCents ?? settings.hourlyRateCents));
  const [amount, setAmount] = useState(centsToInput(entry?.amountCents));
  const [cutPercent, setCutPercent] = useState(String(entry?.cutPercent ?? settings.defaultCutPercent));

  const preview = calcEntryEarnings({
    type,
    hours: parseHours(hours),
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
            <ClockIcon /> Hours
          </TabsTrigger>
          <TabsTrigger value={ENTRY_TYPES.treatment}>
            <ScissorsIcon /> Treatment
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {type === ENTRY_TYPES.hours ? (
        <div className="grid grid-cols-2 gap-3">
          <FormField id="hours" label="Hours" hint="E.g. 4, 3,5 or 3:30">
            <Input
              id="hours"
              name="hours"
              inputMode="decimal"
              value={hours}
              onChange={(e) => setHours(e.target.value)}
              autoFocus
              required
            />
          </FormField>
          <FormField id="hourlyRate" label="Hourly rate (€)">
            <Input
              id="hourlyRate"
              name="hourlyRate"
              inputMode="decimal"
              value={hourlyRate}
              onChange={(e) => setHourlyRate(e.target.value)}
            />
          </FormField>
        </div>
      ) : (
        <>
          <FormField id="description" label="Description" hint="E.g. the dog's name or the treatment">
            <Input
              id="description"
              name="description"
              defaultValue={entry?.description ?? ''}
              placeholder="Bamboe – full trim"
            />
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField id="amount" label="Amount (€)" hint="What the customer paid">
              <Input
                id="amount"
                name="amount"
                inputMode="decimal"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                autoFocus
                required
              />
            </FormField>
            <FormField id="cutPercent" label="Your cut (%)">
              <Input
                id="cutPercent"
                name="cutPercent"
                inputMode="decimal"
                value={cutPercent}
                onChange={(e) => setCutPercent(e.target.value)}
              />
            </FormField>
          </div>
        </>
      )}

      <FormField id="note" label="Note (optional)">
        <Textarea id="note" name="note" rows={2} defaultValue={entry?.note ?? ''} />
      </FormField>

      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">
          Earns <span className="font-semibold text-foreground">{formatCents(preview)}</span>
        </p>
        <div className="flex gap-2">
          <Button type="button" variant="ghost" onClick={onCancel} disabled={isPending}>
            Cancel
          </Button>
          <SubmitButton pending={isPending}>{entry ? 'Save' : 'Add'}</SubmitButton>
        </div>
      </div>
    </form>
  );
}

export default EntryForm;
