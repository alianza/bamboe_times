export const STATEMENT_STATUSES = { draft: 'draft', sent: 'sent', paid: 'paid' } as const;

export const STATEMENT_STATUSES_ENUM = Object.values(STATEMENT_STATUSES);

export const STATEMENT_STATUS_LABELS = {
  unbilled: 'Not reported',
  draft: 'Draft',
  sent: 'Sent',
  paid: 'Paid',
} as const;

/** Allowed status transitions: forward to progress, backward to revert */
export const STATEMENT_TRANSITIONS = {
  draft: ['sent'],
  sent: ['paid', 'draft'],
  paid: ['sent'],
} as const;

/** Statuses in which the entries of a statement can no longer be edited */
export const LOCKED_STATUSES = ['sent', 'paid'] as const;
