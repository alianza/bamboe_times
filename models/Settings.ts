import { model, models, Schema, type Model } from 'mongoose';
import { AUTH_ERROR_MESSAGE, integerValidator } from './constants/common';
import { REPORT_INTERVALS_ENUM } from './constants/reportIntervals';
import { SETTINGS_DEFAULTS } from './constants/settingsDefaults';
import { THEME_COLOR_ENUM } from './constants/themeColors';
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
    displayName: { type: String, trim: true, maxlength: 100, default: SETTINGS_DEFAULTS.displayName },
    hourlyRateCents: {
      type: Number,
      min: [0, 'hourlyRateNegative'],
      validate: integerValidator,
      default: SETTINGS_DEFAULTS.hourlyRateCents,
    },
    defaultCutPercent: {
      type: Number,
      min: [0, 'cutMin'],
      max: [100, 'cutMax'],
      default: SETTINGS_DEFAULTS.defaultCutPercent,
    },
    employerName: { type: String, trim: true, maxlength: 100, default: SETTINGS_DEFAULTS.employerName },
    employerPhone: {
      type: String,
      trim: true,
      match: [/^\+?[\d\s\-()]*$/, 'invalidPhoneValue'],
      default: SETTINGS_DEFAULTS.employerPhone,
    },
    weekStartsOn: {
      type: Number,
      enum: { values: [0, 1], message: 'invalidWeekStartValue' },
      default: SETTINGS_DEFAULTS.weekStartsOn,
    },
    reportInterval: {
      type: String,
      enum: { values: REPORT_INTERVALS_ENUM, message: 'invalidReportIntervalValue' },
      default: SETTINGS_DEFAULTS.reportInterval,
    },
    themeColor: {
      type: String,
      enum: { values: THEME_COLOR_ENUM, message: 'invalidThemeColorValue' },
      default: SETTINGS_DEFAULTS.themeColor,
    },
    userId: { type: String, required: [true, AUTH_ERROR_MESSAGE], unique: true },
  },
  { timestamps: true },
);

export default (models?.Settings as Model<ISettings>) || model<ISettings>('Settings', SettingsSchema);
