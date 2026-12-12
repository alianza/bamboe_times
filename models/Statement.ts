import { model, type Model, models, Schema } from 'mongoose';
import { AUTH_ERROR_MESSAGE, DATE_KEY_REGEX } from './constants/common';
import { STATEMENT_STATUSES, STATEMENT_STATUSES_ENUM } from './constants/statementStatuses';
import type { StatementStatus, Totals } from '@/lib/types';

export interface IStatement {
  userId: string;
  periodStart: string;
  periodEnd: string;
  employerId?: string | null;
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
    periodStart: { type: String, required: true, match: [DATE_KEY_REGEX, 'invalidDateValue'] },
    periodEnd: { type: String, required: true, match: [DATE_KEY_REGEX, 'invalidDateValue'] },
    employerId: { type: String, default: null },
    totals: { type: TotalsSchema, required: true },
    status: {
      type: String,
      enum: { values: STATEMENT_STATUSES_ENUM, message: 'invalidStatusValue' },
      default: STATEMENT_STATUSES.draft,
    },
    sentAt: { type: Date, default: null },
    paidAt: { type: Date, default: null },
    note: { type: String, trim: true, maxlength: [500, 'noteTooLong'] },
    userId: { type: String, required: [true, AUTH_ERROR_MESSAGE] },
  },
  { timestamps: true },
);

StatementSchema.index({ userId: 1, status: 1, periodStart: -1 });

StatementSchema.pre('validate', function () {
  if (this.periodStart > this.periodEnd) throw new Error('periodOrder');
});

export default (models?.Statement as Model<IStatement>) || model<IStatement>('Statement', StatementSchema);
