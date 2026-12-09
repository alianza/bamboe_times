import { model, models, Schema, type Model, type Types } from 'mongoose';
import { AUTH_ERROR_MESSAGE, DATE_KEY_REGEX, integerValidator, TIME_REGEX } from './constants/common';
import { ENTRY_TYPES, ENTRY_TYPES_ENUM } from './constants/entryTypes';
import type { EntryType } from '@/lib/types';

export interface IEntry {
  userId: string;
  date: string;
  type: EntryType;
  hours?: number | null;
  hourlyRateCents?: number | null;
  startTime?: string | null;
  endTime?: string | null;
  breakMinutes?: number | null;
  description?: string | null;
  amountCents?: number | null;
  cutPercent?: number | null;
  note?: string | null;
  statementId: Types.ObjectId | null;
}

const EntrySchema = new Schema<IEntry>(
  {
    date: {
      type: String,
      required: [true, 'dateRequired'],
      match: [DATE_KEY_REGEX, 'invalidDateValue'],
    },
    type: {
      type: String,
      enum: { values: ENTRY_TYPES_ENUM, message: 'invalidEntryTypeValue' },
      required: [true, 'entryTypeRequired'],
    },
    hours: {
      type: Number,
      min: [0.01, 'hoursMin'],
      max: [24, 'hoursMax'],
    },
    hourlyRateCents: { type: Number, min: [0, 'hourlyRateNegative'], validate: integerValidator },
    startTime: { type: String, match: [TIME_REGEX, 'invalidStartTimeValue'] },
    endTime: { type: String, match: [TIME_REGEX, 'invalidEndTimeValue'] },
    breakMinutes: {
      type: Number,
      min: [0, 'breakNegative'],
      validate: {
        validator: (value: number | null) => value == null || Number.isInteger(value),
        message: 'breakNotWhole',
      },
    },
    description: { type: String, trim: true, maxlength: [200, 'descriptionTooLong'] },
    amountCents: { type: Number, min: [0, 'amountNegative'], validate: integerValidator },
    cutPercent: { type: Number, min: [0, 'cutMin'], max: [100, 'cutMax'] },
    note: { type: String, trim: true, maxlength: [500, 'noteTooLong'] },
    statementId: { type: Schema.Types.ObjectId, ref: 'Statement', default: null },
    userId: { type: String, required: [true, AUTH_ERROR_MESSAGE] },
  },
  { timestamps: true },
);

EntrySchema.index({ userId: 1, date: 1 });
EntrySchema.index({ userId: 1, statementId: 1 });

// Each entry type requires its own fields; fields of the other type are cleared
EntrySchema.pre('validate', function () {
  if (this.type === ENTRY_TYPES.hours) {
    if (this.hours == null) throw new Error('hoursRequired');
    if (this.hourlyRateCents == null) throw new Error('hourlyRateRequired');
    if (!this.startTime !== !this.endTime) throw new Error('shiftTimesRequired');
    if (!this.startTime) this.startTime = this.endTime = this.breakMinutes = undefined;
    this.amountCents = this.cutPercent = this.description = undefined;
  }

  if (this.type === ENTRY_TYPES.treatment) {
    if (this.amountCents == null) throw new Error('amountRequired');
    if (this.cutPercent == null) throw new Error('cutRequired');
    this.hours = this.hourlyRateCents = this.startTime = this.endTime = this.breakMinutes = undefined;
  }
});

export default (models?.Entry as Model<IEntry>) || model<IEntry>('Entry', EntrySchema);
