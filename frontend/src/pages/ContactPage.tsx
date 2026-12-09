import { MessageSquarePlus, Plus } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { useContact } from '../api/hooks';
import { StatusBadge } from '../components/Badge';
import { Button } from '../components/Button';
import { ConfirmDelete } from '../components/ConfirmDelete';
import { Timeline } from '../components/Entries';
import { PageHeader } from '../components/PageHeader';
import { Panel } from '../components/Panel';
import { RelatedTable } from '../components/RelatedTable';
import { EmptyState } from '../components/States';
import { ActivityDialog } from '../forms/ActivityDialog';
import { ContactDialog } from '../forms/ContactDialog';
import { DealDialog } from '../forms/DealDialog';
import { dealColumns } from './recordColumns';
import { Detail, DetailsPanel, RecordState } from './RecordPage';

export function ContactPage() {
  const id = Number(useParams().id);
  const contact = useContact(id);
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [logging, setLogging] = useState(false);
  const [addingDeal, setAddingDeal] = useState(false);

  if (!contact.data) return <RecordState query={contact} label="contact" />;
  const c = contact.data;
  const role = [c.job_title, c.organization_name].filter(Boolean).join(' at ');

  return (
    <>
      <PageHeader
        title={c.name}
        description={role || 'Contact'}
        action={
          <Button variant="primary" icon={MessageSquarePlus} onClick={() => setLogging(true)}>
            Log activity
          </Button>
        }
      />
      <div className="grid-12">
        <DetailsPanel label="contact" onEdit={() => setEditing(true)} onDelete={() => setDeleting(true)}>
          <Detail label="Status">
            <StatusBadge value={c.status} />
          </Detail>
          <Detail label="Organization">
            {c.organization_id && (
              <Link className="link" to={`/organizations/${c.organization_id}`}>
                {c.organization_name}
              </Link>
            )}
          </Detail>
          <Detail label="Job title">{c.job_title}</Detail>
          <Detail label="Email">
            {c.email && (
              <a className="link" href={`mailto:${c.email}`}>
                {c.email}
              </a>
            )}
          </Detail>
          <Detail label="Phone">
            {c.phone && (
              <a className="link" href={`tel:${c.phone}`}>
                {c.phone}
              </a>
            )}
          </Detail>
        </DetailsPanel>
        <div className="stack span-8">
          <Panel title="Deals" description="Deals where this person is the main contact.">
            {c.deals.length ? (
              <RelatedTable label="Deals" rows={c.deals} columns={dealColumns} href={(d) => `/deals/${d.id}`} />
            ) : (
              <EmptyState
                compact
                line="No deals with this contact yet."
                action={
                  <Button icon={Plus} onClick={() => setAddingDeal(true)}>
                    Add deal
                  </Button>
                }
              />
            )}
          </Panel>
          <Panel
            title="Timeline"
            description="Everything that has happened with this person, newest first, including their deals."
          >
            {c.timeline.length ? (
              <Timeline entries={c.timeline} hide="contact" />
            ) : (
              <EmptyState
                compact
                line="Notes, calls and emails with this person will show here."
                action={
                  <Button icon={MessageSquarePlus} onClick={() => setLogging(true)}>
                    Log the first activity
                  </Button>
                }
              />
            )}
          </Panel>
        </div>
      </div>
      <ContactDialog open={editing} contact={c} onClose={() => setEditing(false)} />
      <ActivityDialog
        open={logging}
        target={{ contact_id: c.id }}
        targetName={c.name}
        onClose={() => setLogging(false)}
      />
      <DealDialog
        open={addingDeal}
        preset={{ contact_id: c.id, organization_id: c.organization_id ?? undefined }}
        onClose={() => setAddingDeal(false)}
      />
      <ConfirmDelete kind="contacts" record={deleting ? c : null} onClose={() => setDeleting(false)} goTo="/contacts" />
    </>
  );
}
