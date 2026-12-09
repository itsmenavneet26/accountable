import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { KeyboardEvent } from 'react';
import { useNavigate } from 'react-router';
import type { Deal } from '../../api/types';
import { OverdueBadge } from '../../components/Badge';
import { date, percent, shortMoney } from '../../lib/format';
import { isOpen, stage } from '../../lib/stages';

/** What a card shows. Also used for the lifted card while dragging. */
export function CardBody({ deal }: { deal: Deal }) {
  if (!isOpen(deal.stage)) {
    return (
      <>
        <span className="mini-name">{deal.name}</span>
        <span className="num t-small">{shortMoney(deal.value)}</span>
      </>
    );
  }
  return (
    <>
      <div className="card-name">{deal.name}</div>
      {deal.organization_name && <div className="t-small muted">{deal.organization_name}</div>}
      <div className="card-figures">
        <span className="num">{shortMoney(deal.value)}</span>
        <span className="t-small muted num">{percent(deal.probability)}</span>
      </div>
      <div className="prob-bar" aria-hidden>
        <span style={{ width: `${deal.probability}%`, background: stage(deal.stage).fill }} />
      </div>
      {(deal.close_date || deal.late) && (
        <div className="card-foot">
          <span className={`t-small${deal.late ? '' : ' muted'}`}>{date(deal.close_date)}</span>
          {deal.late && <OverdueBadge />}
        </div>
      )}
    </>
  );
}

export function cardClass(deal: Deal, extra = '') {
  return [isOpen(deal.stage) ? 'card' : 'card mini', deal.late ? 'late' : '', extra].filter(Boolean).join(' ');
}

export function SortableCard({ deal }: { deal: Deal }) {
  const navigate = useNavigate();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: deal.id });
  const open = () => navigate(`/deals/${deal.id}`);
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Enter' && !isDragging) {
      open();
      return;
    }
    listeners?.onKeyDown?.(event);
  };
  return (
    <div
      ref={setNodeRef}
      className={cardClass(deal, isDragging ? 'slot' : '')}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      {...attributes}
      role="button"
      tabIndex={0}
      {...listeners}
      onKeyDown={onKeyDown}
      onClick={open}
      aria-roledescription="Deal card"
      data-deal-id={deal.id}
    >
      <CardBody deal={deal} />
    </div>
  );
}
