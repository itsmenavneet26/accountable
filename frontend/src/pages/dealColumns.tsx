import type { ColumnDef } from '@tanstack/react-table';
import type { Deal } from '../api/types';
import { OverdueBadge, StageBadge } from '../components/Badge';
import { date, money, percent } from '../lib/format';
import { STAGES } from '../lib/stages';

export const nameColumn: ColumnDef<Deal, unknown> = {
  accessorKey: 'name',
  header: 'Name',
  cell: (c) => <strong>{c.row.original.name}</strong>,
};
export const stageColumn: ColumnDef<Deal, unknown> = {
  accessorKey: 'stage',
  header: 'Stage',
  cell: (c) => <StageBadge value={c.row.original.stage} />,
  sortingFn: (a, b) =>
    STAGES.findIndex((s) => s.key === a.original.stage) - STAGES.findIndex((s) => s.key === b.original.stage),
};
export const valueColumn: ColumnDef<Deal, unknown> = {
  accessorKey: 'value',
  header: 'Value',
  meta: { numeric: true },
  cell: (c) => money(c.row.original.value),
  enableGlobalFilter: false,
};
export const probabilityColumn: ColumnDef<Deal, unknown> = {
  accessorKey: 'probability',
  header: 'Probability',
  meta: { numeric: true },
  cell: (c) => percent(c.row.original.probability),
  enableGlobalFilter: false,
};
export const closeColumn: ColumnDef<Deal, unknown> = {
  accessorFn: (d) => d.close_date ?? '',
  id: 'close_date',
  header: 'Close date',
  enableGlobalFilter: false,
  // The badge sits under the date here, so the full deals table fits its panel on a laptop screen.
  cell: (c) => (
    <span className="cell-with-badge stacked">
      <span className="num">{date(c.row.original.close_date)}</span>
      {c.row.original.late && <OverdueBadge />}
    </span>
  ),
};
