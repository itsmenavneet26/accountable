import { ArrowRightLeft, Check, FileText, Mail, Pencil, Phone, Trash2, Trophy } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { useDeleteActivity, useMarkDone } from '../api/hooks';
import type { Entry } from '../api/types';
import { ActivityDialog } from '../forms/ActivityDialog';
import { date, dateTime, dueIn } from '../lib/format';
import { DoneBadge, OverdueBadge } from './Badge';
import { Button, IconButton } from './Button';
import { Dialog, DialogActions } from './Dialog';

const KIND_NAMES = { note: 'Note', call: 'Call', email: 'Email', stage_change: 'Stage change' };

export function EntryIcon({ entry }: { entry: Entry }) {
  const won = entry.kind === 'stage_change' && entry.to_stage === 'won';
  const Icon = won ? Trophy : { note: FileText, call: Phone, email: Mail, stage_change: ArrowRightLeft }[entry.kind];
  return (
    <span className={`icon${won ? ' won' : ''}`} title={KIND_NAMES[entry.kind]}>
      <Icon strokeWidth={1.75} aria-label={KIND_NAMES[entry.kind]} />
    </span>
  );
}

/** The record an entry belongs to: its deal, or else its contact. */
export function EntryRecord({ entry, hide }: { entry: Entry; hide?: 'deal' | 'contact' }) {
  if (entry.deal_id && hide !== 'deal')
    return (
      <Link className="link" to={`/deals/${entry.deal_id}`}>
        {entry.deal_name}
      </Link>
    );
  if (entry.contact_id && hide !== 'contact' && !entry.deal_id) {
    return (
      <Link className="link" to={`/contacts/${entry.contact_id}`}>
        {entry.contact_name}
      </Link>
    );
  }
  return null;
}

export function FollowUp({ entry }: { entry: Entry }) {
  if (!entry.follow_up_date || entry.follow_up_days === null) return null;
  const full = date(entry.follow_up_date);
  if (entry.follow_up_done) return <DoneBadge>{`Follow-up done`}</DoneBadge>;
  if (entry.follow_up_state === 'overdue')
    return <OverdueBadge title={full}>{dueIn(entry.follow_up_days)}</OverdueBadge>;
  return (
    <span title={full}>
      Follow-up{' '}
      {entry.follow_up_days === 0
        ? 'today'
        : entry.follow_up_days === 1
          ? 'tomorrow'
          : `in ${entry.follow_up_days} days`}
    </span>
  );
}

/** A contact's or deal's timeline, newest first (R33). */
export function Timeline({ entries, hide }: { entries: Entry[]; hide: 'deal' | 'contact' }) {
  const [editing, setEditing] = useState<Entry | null>(null);
  const [deleting, setDeleting] = useState<Entry | null>(null);
  const markDone = useMarkDone();
  const remove = useDeleteActivity();

  return (
    <>
      <ul className="list" aria-label="Timeline">
        {entries.map((entry) => (
          <li key={entry.id}>
            <EntryIcon entry={entry} />
            <div className="body">
              <div>{entry.description}</div>
              <div className="meta t-small">
                <span>{dateTime(entry.occurred_at)}</span>
                <EntryRecord entry={entry} hide={hide} />
                <FollowUp entry={entry} />
              </div>
            </div>
            {entry.kind !== 'stage_change' && (
              <div className="end">
                {entry.follow_up_date && !entry.follow_up_done && (
                  <Button variant="ghost" compact icon={Check} onClick={() => markDone.mutate(entry)}>
                    Mark done
                  </Button>
                )}
                <IconButton icon={Pencil} label="Edit activity" onClick={() => setEditing(entry)} />
                <IconButton icon={Trash2} label="Delete activity" onClick={() => setDeleting(entry)} />
              </div>
            )}
          </li>
        ))}
      </ul>
      <ActivityDialog open={editing !== null} onClose={() => setEditing(null)} activity={editing ?? undefined} />
      <Dialog
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Delete activity"
        description={
          deleting && (
            <>
              Deleting this {KIND_NAMES[deleting.kind].toLowerCase()}, “{deleting.description}”, can't be undone.
            </>
          )
        }
      >
        <DialogActions>
          <Button onClick={() => setDeleting(null)}>Cancel</Button>
          <Button
            variant="destructive"
            onClick={() => deleting && remove.mutate(deleting.id, { onSuccess: () => setDeleting(null) })}
          >
            Delete activity
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
