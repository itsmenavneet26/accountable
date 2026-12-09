import type { ReactNode } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { Button } from '../components/Button';
import { PageHeader } from '../components/PageHeader';
import { Panel } from '../components/Panel';
import { ErrorState, Skeleton } from '../components/States';

/** Loading and error states shared by the three record pages. */
export function RecordState({
  query,
  label,
}: {
  query: { isPending: boolean; isError: boolean; error: Error | null; refetch: () => void };
  label: string;
}) {
  if (query.isPending) {
    return (
      <>
        <div className="page-header" role="status" aria-label="Loading">
          <div>
            <Skeleton height={36} width={320} />
          </div>
        </div>
        <div className="grid-12">
          <div className="panel span-4">
            <Skeleton height={240} />
          </div>
          <div className="panel span-8">
            <Skeleton height={320} />
          </div>
        </div>
      </>
    );
  }
  return (
    <>
      <PageHeader title={`This ${label} couldn't be shown`} />
      <Panel>
        <ErrorState message={query.error?.message ?? 'Something went wrong.'} onRetry={query.refetch} />
      </Panel>
    </>
  );
}

export function DetailsPanel({
  children,
  onEdit,
  onDelete,
  label,
}: {
  children: ReactNode;
  onEdit: () => void;
  onDelete: () => void;
  label: string;
}) {
  return (
    <Panel title="Details" className="span-4">
      <dl className="details">{children}</dl>
      <div className="details-actions">
        <Button icon={Pencil} onClick={onEdit}>
          Edit {label}
        </Button>
        <Button variant="ghost" icon={Trash2} onClick={onDelete}>
          Delete {label}
        </Button>
      </div>
    </Panel>
  );
}

export function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{children || <span className="muted">Not set</span>}</dd>
    </div>
  );
}
