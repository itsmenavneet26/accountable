import type { ColumnDef } from '@tanstack/react-table';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useOrganizations } from '../api/hooks';
import type { Organization } from '../api/types';
import { Button, IconButton } from '../components/Button';
import { ConfirmDelete } from '../components/ConfirmDelete';
import { DataTable } from '../components/DataTable';
import { PageHeader } from '../components/PageHeader';
import { Panel } from '../components/Panel';
import { EmptyState, ErrorState, SkeletonRows } from '../components/States';
import { OrganizationDialog } from '../forms/OrganizationDialog';
import { money } from '../lib/format';

const columns: ColumnDef<Organization, unknown>[] = [
  { accessorKey: 'name', header: 'Name', cell: (c) => <strong>{c.row.original.name}</strong> },
  { accessorKey: 'industry', header: 'Industry' },
  { accessorKey: 'website', header: 'Website' },
  { accessorKey: 'contact_count', header: 'Contacts', meta: { numeric: true } },
  { accessorKey: 'open_deal_count', header: 'Open deals', meta: { numeric: true } },
  {
    accessorKey: 'open_value',
    header: 'Open pipeline',
    meta: { numeric: true },
    cell: (c) => money(c.row.original.open_value),
    enableGlobalFilter: false,
  },
];

export function Organizations() {
  const organizations = useOrganizations();
  const navigate = useNavigate();
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Organization | null>(null);
  const [deleting, setDeleting] = useState<Organization | null>(null);

  return (
    <>
      <PageHeader
        title="Organizations"
        description="The companies you do business with. Open one to see its contacts and deals."
        action={
          <Button variant="primary" icon={Plus} onClick={() => setAdding(true)}>
            Add organization
          </Button>
        }
      />
      <Panel>
        {organizations.isPending ? (
          <SkeletonRows />
        ) : organizations.isError ? (
          <ErrorState
            message={`The organizations couldn't be loaded. ${organizations.error.message}`}
            onRetry={() => organizations.refetch()}
          />
        ) : organizations.data.length === 0 ? (
          <EmptyState
            line="The companies you sell to will be listed here."
            action={
              <Button icon={Plus} onClick={() => setAdding(true)}>
                Add your first organization
              </Button>
            }
          />
        ) : (
          <DataTable
            label="Organizations"
            searchLabel="Search organizations"
            data={organizations.data}
            columns={columns}
            onOpen={(o) => navigate(`/organizations/${o.id}`)}
            actions={(o) => (
              <>
                <IconButton icon={Pencil} label={`Edit ${o.name}`} onClick={() => setEditing(o)} />
                <IconButton icon={Trash2} label={`Delete ${o.name}`} onClick={() => setDeleting(o)} />
              </>
            )}
          />
        )}
      </Panel>
      <OrganizationDialog open={adding} onClose={() => setAdding(false)} />
      <OrganizationDialog
        open={editing !== null}
        organization={editing ?? undefined}
        onClose={() => setEditing(null)}
      />
      <ConfirmDelete kind="organizations" record={deleting} onClose={() => setDeleting(null)} />
    </>
  );
}
