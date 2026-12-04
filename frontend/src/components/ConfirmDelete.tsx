import { useNavigate } from 'react-router';
import { useDelete, useDeleteImpact, type RecordKind } from '../api/hooks';
import type { Impact } from '../api/types';
import { plural } from '../lib/format';
import { Button } from './Button';
import { Dialog, DialogActions } from './Dialog';

const LABELS: Record<RecordKind, string> = { organizations: 'Organization', contacts: 'Contact', deals: 'Deal' };

/** What deleting does to the linked records, with the real counts (R26). */
export function impactText(kind: RecordKind, impact: Impact): string {
  const parts: string[] = [];
  if (kind === 'organizations') {
    const kept = [impact.contacts ? plural(impact.contacts, 'contact') : '', impact.deals ? plural(impact.deals, 'deal') : '']
      .filter(Boolean)
      .join(' and ');
    if (kept) parts.push(`Its ${kept} ${impact.contacts! + impact.deals! === 1 ? 'is' : 'are'} kept without an organization.`);
  } else if (kind === 'contacts') {
    if (impact.activities) parts.push(`Its ${plural(impact.activities, 'activity', 'activities')} ${impact.activities === 1 ? 'is' : 'are'} deleted.`);
    if (impact.deals) parts.push(`Its ${plural(impact.deals, 'deal')} ${impact.deals === 1 ? 'is' : 'are'} kept without a main contact.`);
  } else {
    const n = impact.activities ?? 0;
    const history = (impact.stage_changes ?? 0) > 0;
    if (n && history) parts.push(`Its ${plural(n, 'activity', 'activities')} and stage history are deleted.`);
    else if (n) parts.push(`Its ${plural(n, 'activity', 'activities')} ${n === 1 ? 'is' : 'are'} deleted.`);
    else if (history) parts.push('Its stage history is deleted.');
  }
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
