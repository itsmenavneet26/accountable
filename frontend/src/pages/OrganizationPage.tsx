import { Plus } from 'lucide-react';
import { useState } from 'react';
import { useParams } from 'react-router';
import { useOrganization } from '../api/hooks';
import { Button } from '../components/Button';
import { ConfirmDelete } from '../components/ConfirmDelete';
import { PageHeader } from '../components/PageHeader';
import { Panel } from '../components/Panel';
import { RelatedTable } from '../components/RelatedTable';
import { EmptyState } from '../components/States';
import { ContactDialog } from '../forms/ContactDialog';
import { DealDialog } from '../forms/DealDialog';
import { OrganizationDialog } from '../forms/OrganizationDialog';
import { money, plural } from '../lib/format';
import { contactColumns, dealColumns } from './recordColumns';
import { Detail, DetailsPanel, RecordState } from './RecordPage';

export function OrganizationPage() {
  const id = Number(useParams().id);
  const org = useOrganization(id);
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [addingContact, setAddingContact] = useState(false);
  const [addingDeal, setAddingDeal] = useState(false);

  if (!org.data) return <RecordState query={org} label="organization" />;
  const o = org.data;
  const website = o.website && (o.website.startsWith('http') ? o.website : `https://${o.website}`);

  return (
    <>
      <PageHeader
        title={o.name}
        description={`${o.industry ? `${o.industry}. ` : ''}${plural(o.contact_count, 'contact')} and ${plural(o.open_deal_count, 'open deal')} worth ${money(o.open_value)}.`}
        action={
          <Button variant="primary" icon={Plus} onClick={() => setAddingContact(true)}>
            Add contact
          </Button>
        }
      />
      <div className="grid-12">
        <DetailsPanel label="organization" onEdit={() => setEditing(true)} onDelete={() => setDeleting(true)}>
          <Detail label="Industry">{o.industry}</Detail>
          <Detail label="Website">
            {website && (
              <a className="link" href={website} target="_blank" rel="noreferrer">
                {o.website}
              </a>
            )}
          </Detail>
          <Detail label="Notes">{o.notes}</Detail>
        </DetailsPanel>
        <div className="stack span-8">
          <Panel title="Contacts" description="The people you deal with at this organization.">
            {o.contacts.length ? (
              <RelatedTable
                label="Contacts"
                rows={o.contacts}
                columns={contactColumns}
                href={(c) => `/contacts/${c.id}`}
              />
            ) : (
              <EmptyState
                compact
                line="No contacts at this organization yet."
                action={
                  <Button icon={Plus} onClick={() => setAddingContact(true)}>
                    Add contact
                  </Button>
                }
              />
            )}
          </Panel>
          <Panel title="Deals" description="Every deal with this organization, open and closed.">
            {o.deals.length ? (
              <RelatedTable label="Deals" rows={o.deals} columns={dealColumns} href={(d) => `/deals/${d.id}`} />
            ) : (
              <EmptyState
                compact
                line="No deals with this organization yet."
                action={
                  <Button icon={Plus} onClick={() => setAddingDeal(true)}>
                    Add deal
                  </Button>
                }
              />
            )}
          </Panel>
        </div>
      </div>
      <OrganizationDialog open={editing} organization={o} onClose={() => setEditing(false)} />
      <ContactDialog open={addingContact} organizationId={o.id} onClose={() => setAddingContact(false)} />
      <DealDialog open={addingDeal} preset={{ organization_id: o.id }} onClose={() => setAddingDeal(false)} />
      <ConfirmDelete
        kind="organizations"
        record={deleting ? o : null}
        onClose={() => setDeleting(false)}
        goTo="/organizations"
      />
    </>
  );
}
