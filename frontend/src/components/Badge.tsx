import { Check, Clock } from 'lucide-react';
import { stage, statusName, type StageKey, type StatusKey } from '../lib/stages';

export function StageBadge({ value }: { value: StageKey }) {
  return <span className={`badge b-${value}`}>{stage(value).name}</span>;
}

export function StatusBadge({ value }: { value: StatusKey }) {
  const tone = value === 'qualified' ? 'status-qualified' : value;
  return <span className={`badge b-${tone}`}>{statusName(value)}</span>;
}

export function OverdueBadge({ children = 'Overdue', title }: { children?: string; title?: string }) {
  return (
    <span className="badge b-late" title={title}>
      <Clock strokeWidth={2} aria-hidden />
      {children}
    </span>
  );
}

export function DoneBadge({ children = 'Done' }: { children?: string }) {
  return (
    <span className="badge b-done">
      <Check strokeWidth={2} aria-hidden />
      {children}
    </span>
  );
}
