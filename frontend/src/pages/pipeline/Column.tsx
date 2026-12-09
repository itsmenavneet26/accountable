import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { Plus } from 'lucide-react';
import type { Column as ColumnData, Deal } from '../../api/types';
import { Button } from '../../components/Button';
import { shortMoney } from '../../lib/format';
import { isOpen } from '../../lib/stages';
import { SortableCard } from './Card';

interface Props {
  column: ColumnData;
  deals: Deal[];
  onAdd: () => void;
}

export function Column({ column, deals, onAdd }: Props) {
  const { setNodeRef } = useDroppable({ id: `column-${column.stage}` });
  return (
    <section
      className={`column${isOpen(column.stage) ? '' : ' closed'}`}
      aria-label={`${column.name} column`}
      data-stage={column.stage}
    >
      <header className="column-head">
        <div className="column-title">
          <h2 className="column-name">{column.name}</h2>
          <span className={`badge b-${column.stage}`} aria-label={`${column.count} deals`}>
            {column.count}
          </span>
        </div>
        <div className="column-figure t-small">
          <span className="muted">Total</span>
          <span className="num" data-testid="column-total">
            {shortMoney(column.total)}
          </span>
        </div>
        <div className="column-figure t-small">
          <span className="muted">Expected</span>
          <span className="num" data-testid="column-expected">
            {shortMoney(column.expected)}
          </span>
        </div>
      </header>
      <SortableContext id={column.stage} items={deals.map((d) => d.id)} strategy={verticalListSortingStrategy}>
        <div ref={setNodeRef} className="column-cards">
          {deals.map((deal) => (
            <SortableCard key={deal.id} deal={deal} />
          ))}
          <Button
            variant="ghost"
            compact
            icon={Plus}
            className="add-in-column"
            onClick={onAdd}
            aria-label={`Add deal to ${column.name}`}
          >
            Add deal
          </Button>
        </div>
      </SortableContext>
    </section>
  );
}
