import { MessageSquarePlus } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { useChangeStage, useDeal } from '../api/hooks';
import { OverdueBadge } from '../components/Badge';
import { Button } from '../components/Button';
import { ConfirmDelete } from '../components/ConfirmDelete';
import { Timeline } from '../components/Entries';
import { Select } from '../components/fields';
import { PageHeader } from '../components/PageHeader';
import { Panel } from '../components/Panel';
import { EmptyState } from '../components/States';
import { ActivityDialog } from '../forms/ActivityDialog';
import { DealDialog } from '../forms/DealDialog';
import { date, money, percent } from '../lib/format';
import { STAGES, type StageKey } from '../lib/stages';
import { Detail, DetailsPanel, RecordState } from './RecordPage';

export function DealPage() {
  const id = Number(useParams().id);
  const deal = useDeal(id);
  const changeStage = useChangeStage();
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [logging, setLogging] = useState(false);

  if (!deal.data) return <RecordState query={deal} label="deal" />;
  const d = deal.data;
  const withWhom = [d.organization_name, d.contact_name].filter(Boolean).join(', ');

  return (
    <>
      <PageHeader
        title={d.name}
        description={withWhom ? `A deal with ${withWhom}.` : 'A deal with no organization or contact yet.'}
        action={
          <Button variant="primary" icon={MessageSquarePlus} onClick={() => setLogging(true)}>
            Log activity
          </Button>
        }
      />
      <div className="grid-12">
        <DetailsPanel label="deal" onEdit={() => setEditing(true)} onDelete={() => setDeleting(true)}>
          <div>
            <dt>
              <label htmlFor="deal-stage">Stage</label>
            </dt>
            <dd>
              <Select
                id="deal-stage"
                value={d.stage}
                onChange={(e) => changeStage.mutate({ id: d.id, to: e.target.value as StageKey })}
              >
                {STAGES.map((s) => (
                  <option key={s.key} value={s.key}>
                    {s.name}
                  </option>
                ))}
              </Select>
            </dd>
          </div>
          <Detail label="Value">
            <span className="num">{money(d.value)}</span>
          </Detail>
          <Detail label="Probability of close">
            <span className="num">{percent(d.probability)}</span>
          </Detail>
          <Detail label="Expected revenue">
            <span className="num">{money(d.expected)}</span>
          </Detail>
          <Detail label="Close date">
            {d.close_date && (
              <span className="cell-with-badge">
                <span className="num">{date(d.close_date)}</span> {d.late && <OverdueBadge />}
              </span>
            )}
          </Detail>
          <Detail label="Organization">
            {d.organization_id && (
              <Link className="link" to={`/organizations/${d.organization_id}`}>
                {d.organization_name}
              </Link>
            )}
          </Detail>
          <Detail label="Main contact">
            {d.contact_id && (
              <Link className="link" to={`/contacts/${d.contact_id}`}>
                {d.contact_name}
              </Link>
            )}
          </Detail>
        </DetailsPanel>
        <Panel
          title="Timeline"
          description="Activities and stage changes on this deal, newest first."
          className="span-8"
        >
          {d.timeline.length ? (
            <Timeline entries={d.timeline} hide="deal" />
          ) : (
            <EmptyState
              compact
              line="Notes, calls, emails and stage changes on this deal will show here."
              action={
                <Button icon={MessageSquarePlus} onClick={() => setLogging(true)}>
                  Log the first activity
                </Button>
              }
            />
          )}
        </Panel>
      </div>
      <DealDialog open={editing} deal={d} onClose={() => setEditing(false)} />
      <ActivityDialog open={logging} target={{ deal_id: d.id }} targetName={d.name} onClose={() => setLogging(false)} />
      <ConfirmDelete kind="deals" record={deleting ? d : null} onClose={() => setDeleting(false)} goTo="/deals" />
    </>
  );
}
