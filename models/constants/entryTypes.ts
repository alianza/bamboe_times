export const ENTRY_TYPES = { hours: 'hours', treatment: 'treatment' } as const;

export const ENTRY_TYPES_ENUM = Object.values(ENTRY_TYPES);

export const ENTRY_TYPE_LABELS = { hours: 'Hours worked', treatment: 'Treatment' } as const;

/** How the hours of an hours entry are entered: as a duration, or as a start & end time */
export const HOURS_MODES = { duration: 'duration', times: 'times' } as const;
