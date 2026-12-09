import { model, models, Schema, type Model, type Types } from 'mongoose';
import { AUTH_ERROR_MESSAGE, DATE_KEY_REGEX } from './constants/common';
import { STATEMENT_STATUSES, STATEMENT_STATUSES_ENUM } from './constants/statementStatuses';
import type { StatementStatus, Totals } from '@/lib/types';

export interface IStatement {
  userId: string;
  periodStart: string;
  periodEnd: string;
  entryIds: Types.ObjectId[];
  totals: Totals;
  status: StatementStatus;
  sentAt?: Date | null;
  paidAt?: Date | null;
  note?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const TotalsSchema = new Schema<Totals>(
  {
    totalHours: { type: Number, default: 0 },
    hoursPayCents: { type: Number, default: 0 },
    treatmentCount: { type: Number, default: 0 },
    treatmentGrossCents: { type: Number, default: 0 },
    treatmentEarningsCents: { type: Number, default: 0 },
    totalCents: { type: Number, default: 0 },
  },
  { _id: false },
);

const StatementSchema = new Schema<IStatement>(
  {
    periodStart: { type: String, required: true, match: [DATE_KEY_REGEX, '"{VALUE}" is not a valid date'] },
    periodEnd: { type: String, required: true, match: [DATE_KEY_REGEX, '"{VALUE}" is not a valid date'] },
    entryIds: [{ type: Schema.Types.ObjectId, ref: 'Entry' }],
    totals: { type: TotalsSchema, required: true },
    status: {
      type: String,
      enum: { values: STATEMENT_STATUSES_ENUM, message: '"{VALUE}" is not a valid status' },
      default: STATEMENT_STATUSES.draft,
    },
    sentAt: { type: Date, default: null },
    paidAt: { type: Date, default: null },
    note: { type: String, trim: true, maxlength: [500, 'Note is too long'] },
    userId: { type: String, required: [true, AUTH_ERROR_MESSAGE] },
  },
  { timestamps: true },
);

StatementSchema.index({ userId: 1, status: 1, periodStart: -1 });

StatementSchema.pre('validate', function () {
  if (this.periodStart > this.periodEnd) throw new Error('The start of the period must be before the end');
  if (!this.entryIds.length) throw new Error('A statement must contain at least one entry');
});

export default (models?.Statement as Model<IStatement>) || model<IStatement>('Statement', StatementSchema);
