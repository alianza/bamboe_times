import { model, models, Schema, type Model } from 'mongoose';

interface IShiftReminder {
  _id: string;
  retryAt: Date;
  sentAt?: Date;
  expiresAt: Date;
}

const schema = new Schema<IShiftReminder>({
  _id: { type: String, required: true },
  retryAt: { type: Date, required: true },
  sentAt: { type: Date },
  expiresAt: { type: Date, required: true, expires: 0 },
});

export default (models.ShiftReminder as Model<IShiftReminder> | undefined) ??
  model<IShiftReminder>('ShiftReminder', schema);
