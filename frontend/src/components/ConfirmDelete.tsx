import { useNavigate } from 'react-router';
import { useDelete, useDeleteImpact, type RecordKind } from '../api/hooks';
import type { Impact } from '../api/types';
import { plural } from '../lib/format';
import { Button } from './Button';
import { Dialog, DialogActions } from './Dialog';

const LABELS: Record<RecordKind, string> = { organizations: 'Organization', contacts: 'Contact', deals: 'Deal' };

const isAre = (n: number) => (n === 1 ? 'is' : 'are');

function organizationImpact({ contacts = 0, deals = 0 }: Impact): string[] {
  const kept = [contacts ? plural(contacts, 'contact') : '', deals ? plural(deals, 'deal') : '']
    .filter(Boolean)
    .join(' and ');
  return kept ? [`Its ${kept} ${isAre(contacts + deals)} kept without an organization.`] : [];
}

function contactImpact({ activities = 0, deals = 0 }: Impact): string[] {
  const parts: string[] = [];
  if (activities) parts.push(`Its ${plural(activities, 'activity', 'activities')} ${isAre(activities)} deleted.`);
  if (deals) parts.push(`Its ${plural(deals, 'deal')} ${isAre(deals)} kept without a main contact.`);
  return parts;
}

function dealImpact({ activities = 0, stage_changes = 0 }: Impact): string[] {
  const history = stage_changes > 0;
  if (activities && history)
    return [`Its ${plural(activities, 'activity', 'activities')} and stage history are deleted.`];
  if (activities) return [`Its ${plural(activities, 'activity', 'activities')} ${isAre(activities)} deleted.`];
  if (history) return ['Its stage history is deleted.'];
  return [];
}

const IMPACTS: Record<RecordKind, (impact: Impact) => string[]> = {
  organizations: organizationImpact,
  contacts: contactImpact,
  deals: dealImpact,
};

/** What deleting does to the linked records, with the real counts (R26). */
export function impactText(kind: RecordKind, impact: Impact): string {
  const parts = IMPACTS[kind](impact);
  return parts.length ? parts.join(' ') : 'Nothing else is linked to it.';
}

interface ConfirmDeleteProps {
  kind: RecordKind;
  record: { id: number; name: string } | null;
  onClose: () => void;
  /** Where to go after deleting, when the page showed the deleted record */
  goTo?: string;
}

export function ConfirmDelete({ kind, record, onClose, goTo }: ConfirmDeleteProps) {
  const label = LABELS[kind];
  const impact = useDeleteImpact(kind, record?.id ?? null);
  const remove = useDelete(kind, label);
  const navigate = useNavigate();
  const action = `Delete ${label.toLowerCase()}`;

  const confirm = () => {
    if (!record) return;
    remove.mutate(record.id, {
      onSuccess: () => {
        onClose();
        if (goTo) navigate(goTo);
      },
    });
  };

  return (
    <Dialog
      open={record !== null}
      onOpenChange={(open) => !open && onClose()}
      title={action}
      description={
        record && (
          <>
            Deleting <strong>{record.name}</strong> can't be undone.{' '}
            {impact.data ? impactText(kind, impact.data) : impact.isError ? '' : 'Checking what is linked to it.'}
          </>
        )
      }
    >
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="destructive" onClick={confirm} disabled={!impact.data || remove.isPending}>
          {action}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
