import type { ColumnDef } from '@tanstack/react-table';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useDeals } from '../api/hooks';
import type { Deal } from '../api/types';
import { Button, IconButton } from '../components/Button';
import { ConfirmDelete } from '../components/ConfirmDelete';
import { DataTable } from '../components/DataTable';
import { PageHeader } from '../components/PageHeader';
import { Panel } from '../components/Panel';
import { EmptyState, ErrorState, SkeletonRows } from '../components/States';
import { DealDialog } from '../forms/DealDialog';
import { closeColumn, nameColumn, probabilityColumn, stageColumn, valueColumn } from './dealColumns';

const columns: ColumnDef<Deal, unknown>[] = [
  nameColumn,
  { accessorFn: (d) => d.organization_name ?? '', id: 'organization', header: 'Organization' },
  { accessorFn: (d) => d.contact_name ?? '', id: 'contact', header: 'Main contact' },
  stageColumn,
  valueColumn,
  probabilityColumn,
  closeColumn,
];

export function Deals() {
  const deals = useDeals();
  const navigate = useNavigate();
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Deal | null>(null);
  const [deleting, setDeleting] = useState<Deal | null>(null);

  return (
    <>
      <PageHeader
        title="Deals"
        description="Every potential sale, with its stage, value and close date. Late deals are marked Overdue."
        action={
          <Button variant="primary" icon={Plus} onClick={() => setAdding(true)}>
            Add deal
          </Button>
        }
      />
      <Panel>
        {deals.isPending ? (
          <SkeletonRows />
        ) : deals.isError ? (
          <ErrorState
            message={`The deals couldn't be loaded. ${deals.error.message}`}
            onRetry={() => deals.refetch()}
          />
        ) : deals.data.length === 0 ? (
          <EmptyState
            line="Your potential sales will be listed here."
            action={
              <Button icon={Plus} onClick={() => setAdding(true)}>
                Add your first deal
              </Button>
            }
          />
        ) : (
          <DataTable
            label="Deals"
            searchLabel="Search deals"
            data={deals.data}
            columns={columns}
            onOpen={(d) => navigate(`/deals/${d.id}`)}
            actions={(d) => (
              <>
                <IconButton icon={Pencil} label={`Edit ${d.name}`} onClick={() => setEditing(d)} />
                <IconButton icon={Trash2} label={`Delete ${d.name}`} onClick={() => setDeleting(d)} />
              </>
            )}
          />
        )}
      </Panel>
      <DealDialog open={adding} onClose={() => setAdding(false)} />
      <DealDialog open={editing !== null} deal={editing ?? undefined} onClose={() => setEditing(null)} />
      <ConfirmDelete kind="deals" record={deleting} onClose={() => setDeleting(null)} />
    </>
  );
}
