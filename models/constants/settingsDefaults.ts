import type { SettingsData } from '@/lib/types';
import { REPORT_INTERVALS } from './reportIntervals';
import { THEME_COLORS } from './themeColors';

export const SETTINGS_DEFAULTS: SettingsData = {
  displayName: '',
  hourlyRateCents: 0,
  defaultCutPercent: 0,
  employerName: '',
  employerPhone: '',
  weekStartsOn: 1,
  reportInterval: REPORT_INTERVALS.weekly,
  themeColor: THEME_COLORS.teal,
};
