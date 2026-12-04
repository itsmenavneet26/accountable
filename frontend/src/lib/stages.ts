// Stages and statuses, in the same order and with the same probabilities as the backend (rules.py).

export type StageKey = 'new' | 'qualified' | 'proposal' | 'negotiation' | 'won' | 'lost';
export type StatusKey = 'lead' | 'qualified' | 'customer';

export interface Stage {
  key: StageKey;
  name: string;
  probability: number;
  /** Fill color for charts, bars and the split bar */
  fill: string;
}

export const STAGES: Stage[] = [
  { key: 'new', name: 'New', probability: 10, fill: 'var(--info)' },
  { key: 'qualified', name: 'Qualified', probability: 25, fill: 'var(--tertiary)' },
  { key: 'proposal', name: 'Proposal', probability: 50, fill: 'var(--secondary)' },
  { key: 'negotiation', name: 'Negotiation', probability: 75, fill: 'var(--primary)' },
  { key: 'won', name: 'Won', probability: 100, fill: 'var(--primary-ink)' },
  { key: 'lost', name: 'Lost', probability: 0, fill: 'var(--ink-muted)' },
];

export const OPEN_STAGES: StageKey[] = ['new', 'qualified', 'proposal', 'negotiation'];

export const STATUSES: { key: StatusKey; name: string }[] = [
  { key: 'lead', name: 'Lead' },
  { key: 'qualified', name: 'Qualified' },
  { key: 'customer', name: 'Customer' },
];

export function stage(key: StageKey): Stage {
  return STAGES.find((s) => s.key === key)!;
}

export function isOpen(key: StageKey): boolean {
  return OPEN_STAGES.includes(key);
}

export function statusName(key: StatusKey): string {
  return STATUSES.find((s) => s.key === key)!.name;
}
