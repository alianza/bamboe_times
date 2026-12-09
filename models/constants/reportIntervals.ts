export const REPORT_INTERVALS = { weekly: 'weekly', biweekly: 'biweekly', monthly: 'monthly' } as const;

export const REPORT_INTERVALS_ENUM = Object.values(REPORT_INTERVALS);

export const REPORT_INTERVAL_LABELS = {
  weekly: 'Every week',
  biweekly: 'Every 2 weeks',
  monthly: 'Every month',
} as const;

/** Name of a single period, e.g. "Report week" or "Last 2 weeks" */
export const REPORT_INTERVAL_PERIOD_NAMES = { weekly: 'week', biweekly: '2 weeks', monthly: 'month' } as const;
