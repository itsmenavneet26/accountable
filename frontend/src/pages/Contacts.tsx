import type { ColumnDef } from '@tanstack/react-table';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useContacts } from '../api/hooks';
import type { Contact } from '../api/types';
import { StatusBadge } from '../components/Badge';
import { Button, IconButton } from '../components/Button';
import { ConfirmDelete } from '../components/ConfirmDelete';
import { DataTable } from '../components/DataTable';
import { PageHeader } from '../components/PageHeader';
import { Panel } from '../components/Panel';
import { EmptyState, ErrorState, SkeletonRows } from '../components/States';
import { ContactDialog } from '../forms/ContactDialog';
import { STATUSES, type StatusKey } from '../lib/stages';

const columns: ColumnDef<Contact, unknown>[] = [
  {
    accessorKey: 'name',
    header: 'Name',
    cell: (c) => <strong>{c.row.original.name}</strong>,
    sortingFn: (a, b) =>
      `${a.original.last_name} ${a.original.first_name}`.localeCompare(
        `${b.original.last_name} ${b.original.first_name}`,
      ),
  },
  { accessorFn: (c) => c.organization_name ?? '', id: 'organization', header: 'Organization' },
  { accessorKey: 'job_title', header: 'Job title' },
  { accessorKey: 'email', header: 'Email' },
  { accessorKey: 'phone', header: 'Phone' },
  {
    accessorKey: 'status',
    header: 'Status',
    cell: (c) => <StatusBadge value={c.row.original.status} />,
    sortingFn: (a, b) =>
      STATUSES.findIndex((s) => s.key === a.original.status) - STATUSES.findIndex((s) => s.key === b.original.status),
  },
];

export function Contacts() {
  const contacts = useContacts();
  const navigate = useNavigate();
  const [status, setStatus] = useState<StatusKey | 'all'>('all');
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Contact | null>(null);
  const [deleting, setDeleting] = useState<Contact | null>(null);
  const rows = contacts.data?.filter((c) => status === 'all' || c.status === status) ?? [];

  return (
    <>
      <PageHeader
        title="Contacts"
        description="The people you deal with: leads, qualified contacts and customers."
        action={
          <Button variant="primary" icon={Plus} onClick={() => setAdding(true)}>
            Add contact
          </Button>
        }
      />
      <Panel>
        {contacts.isPending ? (
          <SkeletonRows />
        ) : contacts.isError ? (
          <ErrorState
            message={`The contacts couldn't be loaded. ${contacts.error.message}`}
            onRetry={() => contacts.refetch()}
          />
        ) : contacts.data.length === 0 ? (
          <EmptyState
            line="Your leads, qualified contacts and customers will be listed here."
            action={
              <Button icon={Plus} onClick={() => setAdding(true)}>
                Add your first contact
              </Button>
            }
          />
        ) : (
          <DataTable
            label="Contacts"
            searchLabel="Search contacts"
            data={rows}
            columns={columns}
            noMatches={status === 'all' ? undefined : 'No contacts with this status match.'}
            onOpen={(c) => navigate(`/contacts/${c.id}`)}
            toolbar={
              <div className="segmented" role="group" aria-label="Filter by status">
                {[{ key: 'all' as const, name: 'All' }, ...STATUSES].map((s) => (
                  <button key={s.key} type="button" aria-pressed={status === s.key} onClick={() => setStatus(s.key)}>
                    {s.name}
                  </button>
                ))}
              </div>
            }
            actions={(c) => (
              <>
                <IconButton icon={Pencil} label={`Edit ${c.name}`} onClick={() => setEditing(c)} />
                <IconButton icon={Trash2} label={`Delete ${c.name}`} onClick={() => setDeleting(c)} />
              </>
            )}
          />
        )}
      </Panel>
      <ContactDialog open={adding} onClose={() => setAdding(false)} />
      <ContactDialog open={editing !== null} contact={editing ?? undefined} onClose={() => setEditing(null)} />
      <ConfirmDelete kind="contacts" record={deleting} onClose={() => setDeleting(null)} />
    </>
  );
}
