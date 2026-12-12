import { model, type Model, models, Schema, type Types } from 'mongoose';
import { AUTH_ERROR_MESSAGE, DATE_KEY_REGEX, integerValidator, TIME_REGEX } from './constants/common';
import { ENTRY_TYPES, ENTRY_TYPES_ENUM } from './constants/entryTypes';
import type { EntryType } from '@/lib/types';

export interface IEntry {
  userId: string;
  date: string;
  type: EntryType;
  employerId?: string | null;
  hours?: number | null;
  hourlyRateCents?: number | null;
  startTime?: string | null;
  endTime?: string | null;
  breakMinutes?: number | null;
  description?: string | null;
  amountCents?: number | null;
  cutPercent?: number | null;
  note?: string | null;
  isDraft?: boolean;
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
    employerId: { type: String, default: null },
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
    isDraft: { type: Boolean, default: false },
    statementId: { type: Schema.Types.ObjectId, ref: 'Statement', default: null },
    userId: { type: String, required: [true, AUTH_ERROR_MESSAGE] },
  },
  { timestamps: true },
);

EntrySchema.index({ userId: 1, date: 1 });
EntrySchema.index({ userId: 1, employerId: 1, date: 1 });
EntrySchema.index({ userId: 1, statementId: 1 });

// Each entry type requires its own fields; fields of the other type are cleared
EntrySchema.pre('validate', function () {
  if (this.isDraft && this.statementId) throw new Error('An entry in a report cannot be saved as a draft');

  if (this.type === ENTRY_TYPES.hours) {
    if (this.hours == null && !(this.isDraft && this.startTime && !this.endTime)) throw new Error('hoursRequired');
    if (this.hourlyRateCents == null) throw new Error('hourlyRateRequired');
    if ((!this.startTime && this.endTime) || (this.startTime && !this.endTime && !this.isDraft)) {
      throw new Error('shiftTimesRequired');
    }
    if (!this.startTime) this.startTime = this.endTime = this.breakMinutes = undefined;
    this.amountCents = this.cutPercent = this.description = undefined;
  }

  if (this.type === ENTRY_TYPES.treatment) {
    if (this.amountCents == null) throw new Error('amountRequired');
    if (this.cutPercent == null) throw new Error('cutRequired');
    this.hours = this.hourlyRateCents = this.startTime = this.endTime = this.breakMinutes = undefined;
  }
});

// Next.js can reload this module while Mongoose still holds the previous validation hooks.
export default process.env.NODE_ENV === 'development'
  ? model<IEntry>('Entry', EntrySchema, undefined, { overwriteModels: true })
  : ((models.Entry as Model<IEntry> | undefined) ?? model<IEntry>('Entry', EntrySchema));
