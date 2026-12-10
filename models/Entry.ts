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
  isDraft?: boolean;
  shiftTimeZone?: string | null;
  shiftStartsAt?: Date | null;
  statementId: Types.ObjectId | null;
}

const EntrySchema = new Schema<IEntry>(
  {
    date: {
      type: String,
      required: [true, 'Date is required'],
      match: [DATE_KEY_REGEX, '"{VALUE}" is not a valid date'],
    },
    type: {
      type: String,
      enum: { values: ENTRY_TYPES_ENUM, message: '"{VALUE}" is not a valid entry type' },
      required: [true, 'Entry type is required'],
    },
    hours: {
      type: Number,
      min: [0.01, 'Hours must be more than 0'],
      max: [24, 'You cannot work more than 24 hours in a day'],
    },
    hourlyRateCents: { type: Number, min: [0, 'Hourly rate cannot be negative'], validate: integerValidator },
    startTime: { type: String, match: [TIME_REGEX, '"{VALUE}" is not a valid start time'] },
    endTime: { type: String, match: [TIME_REGEX, '"{VALUE}" is not a valid end time'] },
    breakMinutes: {
      type: Number,
      min: [0, 'Break cannot be negative'],
      validate: {
        validator: (value: number | null) => value == null || Number.isInteger(value),
        message: 'Break must be a whole number of minutes',
      },
    },
    description: { type: String, trim: true, maxlength: [200, 'Description is too long'] },
    amountCents: { type: Number, min: [0, 'Amount cannot be negative'], validate: integerValidator },
    cutPercent: { type: Number, min: [0, 'Cut must be at least 0%'], max: [100, 'Cut cannot be more than 100%'] },
    note: { type: String, trim: true, maxlength: [500, 'Note is too long'] },
    isDraft: { type: Boolean, default: false },
    shiftTimeZone: { type: String },
    shiftStartsAt: { type: Date },
    statementId: { type: Schema.Types.ObjectId, ref: 'Statement', default: null },
    userId: { type: String, required: [true, AUTH_ERROR_MESSAGE] },
  },
  { timestamps: true },
);

EntrySchema.index({ userId: 1, date: 1 });
EntrySchema.index({ userId: 1, statementId: 1 });
EntrySchema.index({ shiftStartsAt: 1 }, { partialFilterExpression: { isDraft: true } });

// Each entry type requires its own fields; fields of the other type are cleared
EntrySchema.pre('validate', function () {
  if (this.isDraft && this.statementId) throw new Error('An entry in a report cannot be saved as a draft');

  if (this.type === ENTRY_TYPES.hours) {
    if (this.hourlyRateCents == null) throw new Error('Hourly rate is required');
    if (this.endTime && !this.startTime) throw new Error('A start time is required with an end time');
    if (this.startTime && !this.endTime) {
      if (!this.isDraft) throw new Error('An end time is required');
      this.hours = undefined;
    } else if (this.hours == null) {
      throw new Error('Hours are required');
    }
    if (!this.startTime) this.startTime = this.endTime = this.breakMinutes = undefined;
    this.amountCents = this.cutPercent = this.description = undefined;
  }

  if (this.type === ENTRY_TYPES.treatment) {
    if (this.amountCents == null) throw new Error('Amount is required');
    if (this.cutPercent == null) throw new Error('Cut percentage is required');
    this.hours = this.hourlyRateCents = this.startTime = this.endTime = this.breakMinutes = undefined;
  }
});

// Next.js can reload this module while Mongoose still holds the previous validation hooks.
export default process.env.NODE_ENV === 'development'
  ? model<IEntry>('Entry', EntrySchema, undefined, { overwriteModels: true })
  : ((models.Entry as Model<IEntry> | undefined) ?? model<IEntry>('Entry', EntrySchema));
