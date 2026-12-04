import type { Contact, Deal } from '../api/types';
import { OverdueBadge, StageBadge, StatusBadge } from '../components/Badge';
import type { RelatedColumn } from '../components/RelatedTable';
import { date, money } from '../lib/format';

export const dealColumns: RelatedColumn<Deal>[] = [
  { header: 'Name', cell: (d) => <strong>{d.name}</strong> },
  { header: 'Stage', cell: (d) => <StageBadge value={d.stage} /> },
  { header: 'Value', cell: (d) => money(d.value), numeric: true },
  {
    header: 'Close date',
    cell: (d) => (
      <span className="cell-with-badge">
        <span className="num">{date(d.close_date)}</span>
        {d.late && <OverdueBadge />}
      </span>
    ),
  },
];

export const contactColumns: RelatedColumn<Contact>[] = [
  { header: 'Name', cell: (c) => <strong>{c.name}</strong> },
  { header: 'Job title', cell: (c) => c.job_title },
  { header: 'Email', cell: (c) => c.email },
  { header: 'Status', cell: (c) => <StatusBadge value={c.status} /> },
];
