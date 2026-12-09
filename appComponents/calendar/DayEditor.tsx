'use client';

import { useState } from 'react';
import { ClockIcon, LockIcon, PencilIcon, PlusIcon, ScissorsIcon, Trash2Icon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import ConfirmButton from '@/appComponents/common/ConfirmButton';
import ResponsiveDialog from '@/appComponents/common/ResponsiveDialog';
import StatusBadge from '@/appComponents/common/StatusBadge';
import EntryForm from './EntryForm';
import { deleteEntry } from '@/lib/actions/entries';
import { useTranslations } from 'next-intl';
import { calcEntryEarnings, calcTotals } from '@/lib/commonUtils';
import { useFormatters } from '@/lib/formatters';
import { ENTRY_TYPES } from '@/models/constants/entryTypes';
import { LOCKED_STATUSES } from '@/models/constants/statementStatuses';
import type { DateKey, EntryData, SettingsData } from '@/lib/types';

type DayEditorProps = {
  date: DateKey | null;
  entries: EntryData[];
  settings: SettingsData;
  onClose: () => void;
};

export const isLocked = (entry: EntryData) => (LOCKED_STATUSES as readonly string[]).includes(entry.status);

function EntryRow({ entry, onEdit }: { entry: EntryData; onEdit: () => void }) {
  const t = useTranslations('Calendar.dayEditor');
  const f = useFormatters();
  const locked = isLocked(entry);
  const isHours = entry.type === ENTRY_TYPES.hours;
  const Icon = isHours ? ClockIcon : ScissorsIcon;

  return (
    <li className="flex items-center gap-3 rounded-lg border p-3">
      <Icon className="size-4 shrink-0 text-muted-foreground" />
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">
          {isHours
            ? `${f.entryHours(entry)} × ${f.cents(entry.hourlyRateCents ?? 0)}`
            : `${entry.description || t('treatment')}`}
        </p>
        <p className="truncate text-xs text-muted-foreground">
          {isHours ? t('hours') : `${f.cents(entry.amountCents ?? 0)} × ${entry.cutPercent}%`}
          {entry.note && ` · ${entry.note}`}
        </p>
        <StatusBadge status={entry.status} className="mt-1" />
      </div>
      <span className="font-semibold tabular-nums">{f.cents(calcEntryEarnings(entry))}</span>
      {locked ? (
        <LockIcon className="size-4 text-muted-foreground" aria-label={t('locked')} />
      ) : (
        <div className="flex">
          <Button variant="ghost" size="icon-sm" onClick={onEdit} aria-label={t('editEntry')}>
            <PencilIcon />
          </Button>
          <ConfirmButton
            variant="ghost"
            size="icon-sm"
            aria-label={t('deleteEntry')}
            title={t('deleteTitle')}
            description={t('deleteDescription')}
            confirmLabel={t('delete')}
            destructive
            action={() => deleteEntry(entry.id)}
          >
            <Trash2Icon />
          </ConfirmButton>
        </div>
      )}
    </li>
  );
}

/**
 * Shows the entries of a day and lets you add, edit & delete them
 */
function DayEditor({ date, entries, settings, onClose }: DayEditorProps) {
  const t = useTranslations('Calendar.dayEditor');
  const f = useFormatters();
  // undefined = list view, null = new entry, string = editing that entry
  const [editingId, setEditingId] = useState<string | null | undefined>(entries.length ? undefined : null);
  const editing = editingId ? entries.find(({ id }) => id === editingId) : undefined;
  const showForm = editingId === null || !!editing;
  const totals = calcTotals(entries);

  if (!date) return null;

  return (
    <ResponsiveDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={f.dateKey(date, 'EEEE d MMMM yyyy')}
      description={entries.length ? t('total', { amount: f.cents(totals.totalCents) }) : t('noEntries')}
    >
      {showForm ? (
        <EntryForm
          key={editingId ?? 'new'}
          date={date}
          settings={settings}
          entry={editing}
          onSaved={() => setEditingId(undefined)}
          onCancel={() => (entries.length ? setEditingId(undefined) : onClose())}
        />
      ) : (
        <div className="flex flex-col gap-3">
          <ul className="flex flex-col gap-2">
            {entries.map((entry) => (
              <EntryRow key={entry.id} entry={entry} onEdit={() => setEditingId(entry.id)} />
            ))}
          </ul>
          <Button variant="outline" onClick={() => setEditingId(null)}>
            <PlusIcon /> {t('addEntry')}
          </Button>
        </div>
      )}
    </ResponsiveDialog>
  );
}

export default DayEditor;
