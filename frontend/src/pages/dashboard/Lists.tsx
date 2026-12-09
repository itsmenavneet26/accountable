import { Check } from 'lucide-react';
import { useMarkDone } from '../../api/hooks';
import type { Entry } from '../../api/types';
import { OverdueBadge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { EntryIcon, EntryRecord } from '../../components/Entries';
import { EmptyState } from '../../components/States';
import { date, dueIn } from '../../lib/format';

/** When a follow-up is due, in words. Every follow-up has a date, so it has a number of days. */
function due(entry: Entry): string {
  return entry.follow_up_days === null ? '' : dueIn(entry.follow_up_days);
}

export function FollowUps({ entries }: { entries: Entry[] }) {
  const markDone = useMarkDone();
  if (!entries.length) {
    return (
      <EmptyState
        compact
        line="Nothing to follow up. Give an activity a follow-up date and it shows here until it's done."
      />
    );
  }
  return (
    <ul className="list" aria-label="Follow-ups">
      {entries.map((entry) => (
        <li key={entry.id}>
          <EntryIcon entry={entry} />
          <div className="body">
            <div>{entry.description}</div>
            <div className="meta t-small">
              <EntryRecord entry={entry} />
              {entry.follow_up_state === 'overdue' ? (
                <OverdueBadge title={date(entry.follow_up_date)}>{due(entry)}</OverdueBadge>
              ) : (
                <span title={date(entry.follow_up_date)}>{due(entry)}</span>
              )}
            </div>
          </div>
          <div className="end">
            <Button
              variant="ghost"
              compact
              icon={Check}
              onClick={() => markDone.mutate(entry)}
              aria-label={`Mark done: ${entry.description}`}
            >
              Mark done
            </Button>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function RecentActivity({ entries }: { entries: Entry[] }) {
  if (!entries.length) {
    return <EmptyState compact line="Notes, calls, emails and stage changes will show here as they happen." />;
  }
  return (
    <ul className="list" aria-label="Recent activity">
      {entries.map((entry) => (
        <li key={entry.id}>
          <EntryIcon entry={entry} />
          <div className="body">
            <div>{entry.description}</div>
            <div className="meta t-small">
              <EntryRecord entry={entry} />
            </div>
          </div>
          <div className="end t-small muted">{date(entry.occurred_at)}</div>
        </li>
      ))}
    </ul>
  );
}
