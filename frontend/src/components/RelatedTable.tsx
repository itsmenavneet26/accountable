import type { ReactNode } from 'react';
import { useNavigate } from 'react-router';

export interface RelatedColumn<T> {
  header: string;
  cell: (row: T) => ReactNode;
  numeric?: boolean;
}

/** A plain table of linked records on a record page. A click or Enter opens the record. */
export function RelatedTable<T extends { id: number }>({
  label,
  rows,
  columns,
  href,
}: {
  label: string;
  rows: T[];
  columns: RelatedColumn<T>[];
  href: (row: T) => string;
}) {
  const navigate = useNavigate();
  return (
    <div className="table-scroll">
      <table className="table" aria-label={label}>
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.header} className={c.numeric ? 'numeric' : undefined}>
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.id}
              tabIndex={0}
              onClick={() => navigate(href(row))}
              onKeyDown={(e) => e.key === 'Enter' && navigate(href(row))}
            >
              {columns.map((c) => (
                <td key={c.header} className={c.numeric ? 'numeric' : undefined}>
                  {c.cell(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
