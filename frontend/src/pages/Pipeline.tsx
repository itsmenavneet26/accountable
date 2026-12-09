import {
  closestCenter,
  closestCorners,
  DndContext,
  pointerWithin,
  rectIntersection,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type Announcements,
  type CollisionDetection,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
  type UniqueIdentifier,
} from '@dnd-kit/core';
import { arrayMove, sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { Plus } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { useMoveDeal, usePipeline } from '../api/hooks';
import type { Board, Deal } from '../api/types';
import { Button } from '../components/Button';
import { PageHeader } from '../components/PageHeader';
import { Panel } from '../components/Panel';
import { ErrorState, Skeleton } from '../components/States';
import { DealDialog } from '../forms/DealDialog';
import { stage, STAGES, type StageKey } from '../lib/stages';
import { CardBody, cardClass } from './pipeline/Card';
import { Column } from './pipeline/Column';
import { Summary } from './pipeline/Summary';

type Items = Record<StageKey, number[]>;

const itemsOf = (board: Board): Items =>
  Object.fromEntries(board.columns.map((c) => [c.stage, c.deals.map((d) => d.id)])) as Items;

/** The column a card or column id belongs to on the given board. */
const stageOf = (id: UniqueIdentifier, from: Items): StageKey | undefined => {
  if (typeof id === 'string' && id.startsWith('column-')) return id.slice(7) as StageKey;
  return (Object.keys(from) as StageKey[]).find((k) => from[k].includes(Number(id)));
};

export function Pipeline() {
  const pipeline = usePipeline();
  const [adding, setAdding] = useState<StageKey | null>(null);

  return (
    <>
      <PageHeader
        title="Pipeline"
        description="Drag a deal to change its stage or its place in a column. The totals change as soon as it lands."
        action={
          <Button variant="primary" icon={Plus} onClick={() => setAdding('new')}>
            Add deal
          </Button>
        }
      />
      {pipeline.isPending ? (
        <>
          <div className="panel pipeline-summary">
            <Skeleton height={56} />
          </div>
          <div className="board">
            {STAGES.map((s) => (
              <div key={s.key} className="column">
                <Skeleton height={320} />
              </div>
            ))}
          </div>
        </>
      ) : pipeline.isError ? (
        <Panel>
          <ErrorState
            message={`The pipeline couldn't be loaded. ${pipeline.error.message}`}
            onRetry={() => pipeline.refetch()}
          />
        </Panel>
      ) : (
        <>
          <Summary board={pipeline.data} />
          <BoardView board={pipeline.data} onAdd={setAdding} />
        </>
      )}
      <DealDialog open={adding !== null} preset={{ stage: adding ?? 'new' }} onClose={() => setAdding(null)} />
    </>
  );
}

function BoardView({ board, onAdd }: { board: Board; onAdd: (stage: StageKey) => void }) {
  const move = useMoveDeal();
  // The board while a card is being dragged. The ref lets every drag handler read the latest copy,
  // even one dnd-kit calls before React has re-rendered.
  const [items, setItemsState] = useState<Items | null>(null);
  const itemsRef = useRef<Items | null>(null);
  const droppedIn = useRef<StageKey | undefined>(undefined);
  const setItems = (next: Items | null) => {
    itemsRef.current = next;
    setItemsState(next);
  };
  const [activeId, setActiveId] = useState<number | null>(null);
  const [byKeyboard, setByKeyboard] = useState(false);
  const deals = useMemo(
    () => new Map<number, Deal>(board.columns.flatMap((c) => c.deals.map((d) => [d.id, d]))),
    [board],
  );
  const current = items ?? itemsOf(board);
  const latest = () => itemsRef.current ?? itemsOf(board);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
      keyboardCodes: { start: ['Space'], cancel: ['Escape'], end: ['Space', 'Enter'] },
    }),
  );

  // Prefer the card under the pointer; in the gaps of a column, the nearest card in it; an empty column itself.
  const collisionDetection: CollisionDetection = (args) => {
    const pointer = pointerWithin(args);
    const hits = pointer.length ? pointer : rectIntersection(args);
    const onCard = hits.find((h) => typeof h.id === 'number');
    if (onCard) return [onCard];
    const onColumn = hits.find((h) => typeof h.id === 'string');
    if (onColumn) {
      const ids = latest()[String(onColumn.id).slice(7) as StageKey] ?? [];
      const cards = args.droppableContainers.filter((c) => ids.includes(Number(c.id)));
      return cards.length ? closestCenter({ ...args, droppableContainers: cards }) : [onColumn];
    }
    return closestCorners(args);
  };

  const onDragStart = ({ active, activatorEvent }: DragStartEvent) => {
    setActiveId(Number(active.id));
    setByKeyboard(activatorEvent instanceof KeyboardEvent);
    setItems(itemsOf(board));
  };

  const onDragOver = ({ active, over }: DragOverEvent) => {
    const prev = itemsRef.current;
    if (!over || !prev) return;
    const from = stageOf(active.id, prev);
    const to = stageOf(over.id, prev);
    if (!from || !to || from === to) return;
    const id = Number(active.id);
    const target = prev[to];
    const overIndex = target.indexOf(Number(over.id));
    const index = overIndex >= 0 ? overIndex : target.length;
    setItems({
      ...prev,
      [from]: prev[from].filter((x) => x !== id),
      [to]: [...target.slice(0, index), id, ...target.slice(index)],
    });
  };

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    const id = Number(active.id);
    const original = itemsOf(board);
    const startStage = stageOf(id, original);
    const now = latest();
    let final = now;
    const to = over ? stageOf(over.id, now) : undefined;
    droppedIn.current = to;
    if (over && to && startStage) {
      const list = now[to];
      const oldIndex = list.indexOf(id);
      const overIndex = list.indexOf(Number(over.id));
      if (oldIndex >= 0 && overIndex >= 0 && oldIndex !== overIndex)
        final = { ...now, [to]: arrayMove(list, oldIndex, overIndex) };
      const index = final[to].indexOf(id);
      if (to !== startStage || index !== original[startStage].indexOf(id)) {
        move.mutate({ id, to, index, changedStage: to !== startStage });
      }
    }
    setItems(null);
    setActiveId(null);
  };

  const onDragCancel = () => {
    setItems(null);
    setActiveId(null);
  };

  const name = (id: UniqueIdentifier) => deals.get(Number(id))?.name ?? 'The deal';
  const announcements: Announcements = {
    onDragStart: ({ active }) =>
      `Picked up ${name(active.id)}. Use the arrow keys to move it, Space to drop it, Escape to cancel.`,
    onDragOver: ({ active, over }) =>
      over ? `${name(active.id)} is over ${stage(stageOf(over.id, latest()) ?? 'new').name}.` : undefined,
    onDragEnd: ({ active }) =>
      droppedIn.current
        ? `${name(active.id)} dropped in ${stage(droppedIn.current).name}.`
        : `${name(active.id)} was not moved.`,
    onDragCancel: ({ active }) => `Moving ${name(active.id)} was cancelled.`,
  };

  const active = activeId !== null ? deals.get(activeId) : undefined;
  // While dragging, the lifted card takes the look of the column it is over.
  const lifted = active && { ...active, stage: stageOf(active.id, current) ?? active.stage };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collisionDetection}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragEnd={onDragEnd}
      onDragCancel={onDragCancel}
      accessibility={{
        announcements,
        screenReaderInstructions: {
          draggable:
            'Press Enter to open the deal. To move it, press Space, use the arrow keys, then press Space again to drop it or Escape to cancel.',
        },
      }}
    >
      <div className="board">
        {board.columns.map((column) => (
          <Column
            key={column.stage}
            column={column}
            deals={current[column.stage].flatMap((id) => deals.get(id) ?? [])}
            onAdd={() => onAdd(column.stage)}
          />
        ))}
      </div>
      <DragOverlay>
        {lifted && (
          <div className={cardClass(lifted, byKeyboard ? 'lifted' : 'lifted tilted')}>
            <CardBody deal={lifted} />
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}
