import type { ColumnDef } from '@tanstack/react-table';
import type { Deal } from '../api/types';
import { OverdueBadge, StageBadge } from '../components/Badge';
import { date, money, percent } from '../lib/format';
import { STAGES } from '../lib/stages';

export const nameColumn: ColumnDef<Deal, any> = { accessorKey: 'name', header: 'Name', cell: (c) => <strong>{c.getValue()}</strong> };
export const stageColumn: ColumnDef<Deal, any> = {
  accessorKey: 'stage', header: 'Stage', cell: (c) => <StageBadge value={c.getValue()} />,
  sortingFn: (a, b) => STAGES.findIndex((s) => s.key === a.original.stage) - STAGES.findIndex((s) => s.key === b.original.stage),
};
export const valueColumn: ColumnDef<Deal, any> = { accessorKey: 'value', header: 'Value', meta: { numeric: true }, cell: (c) => money(c.getValue()), enableGlobalFilter: false };
export const probabilityColumn: ColumnDef<Deal, any> = { accessorKey: 'probability', header: 'Probability', meta: { numeric: true }, cell: (c) => percent(c.getValue()), enableGlobalFilter: false };
export const closeColumn: ColumnDef<Deal, any> = {
  accessorFn: (d) => d.close_date ?? '', id: 'close_date', header: 'Close date', enableGlobalFilter: false,
  // The badge sits under the date here, so the full deals table fits its panel on a laptop screen.
  cell: (c) => (
    <span className="cell-with-badge stacked">
      <span className="num">{date(c.row.original.close_date)}</span>
      {c.row.original.late && <OverdueBadge />}
    </span>
  ),
};
