import { model, models, Schema, type Model } from 'mongoose';
import { AUTH_ERROR_MESSAGE, integerValidator } from './constants/common';
import { REPORT_INTERVALS, REPORT_INTERVALS_ENUM } from './constants/reportIntervals';
import { THEME_COLOR_ENUM, THEME_COLORS } from './constants/themeColors';
import type { ReportInterval } from '@/lib/types';
import type { ThemeColor } from './constants/themeColors';

export interface ISettings {
  userId: string;
  displayName: string;
  hourlyRateCents: number;
  defaultCutPercent: number;
  employerName: string;
  employerPhone: string;
  weekStartsOn: 0 | 1;
  reportInterval: ReportInterval;
  themeColor: ThemeColor;
}

const SettingsSchema = new Schema<ISettings>(
  {
    displayName: { type: String, trim: true, maxlength: 100, default: '' },
    hourlyRateCents: {
      type: Number,
      min: [0, 'Hourly rate cannot be negative'],
      validate: integerValidator,
      default: 0,
    },
    defaultCutPercent: {
      type: Number,
      min: [0, 'Cut must be at least 0%'],
      max: [100, 'Cut cannot be more than 100%'],
      default: 0,
    },
    employerName: { type: String, trim: true, maxlength: 100, default: '' },
    employerPhone: {
      type: String,
      trim: true,
      match: [/^\+?[\d\s\-()]*$/, '"{VALUE}" is not a valid phone number'],
      default: '',
    },
    weekStartsOn: {
      type: Number,
      enum: { values: [0, 1], message: '"{VALUE}" is not a valid start of the week' },
      default: 1,
    },
    reportInterval: {
      type: String,
      enum: { values: REPORT_INTERVALS_ENUM, message: '"{VALUE}" is not a valid report interval' },
      default: REPORT_INTERVALS.weekly,
    },
    themeColor: {
      type: String,
      enum: { values: THEME_COLOR_ENUM, message: '"{VALUE}" is not a valid theme color' },
      default: THEME_COLORS.teal,
    },
    userId: { type: String, required: [true, AUTH_ERROR_MESSAGE], unique: true },
  },
  { timestamps: true },
);

export default (models?.Settings as Model<ISettings>) || model<ISettings>('Settings', SettingsSchema);
