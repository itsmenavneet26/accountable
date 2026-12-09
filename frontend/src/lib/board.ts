// The pipeline's optimistic update: move a card and recalculate the totals in the browser.
// The server's reply then replaces the result, so the server's rules always win.
import type { Board, Column } from '../api/types';
import { isOpen, stage, type StageKey } from './stages';

const cents = (n: number) => Math.round(n * 100);

export function withTotals(columns: Column[]): Board {
  const recalculated = columns.map((c) => ({
    ...c,
    count: c.deals.length,
    total: c.deals.reduce((t, d) => t + cents(d.value), 0) / 100,
    expected: c.deals.reduce((t, d) => t + cents(d.expected), 0) / 100,
  }));
  const open = recalculated.filter((c) => isOpen(c.stage));
  return {
    columns: recalculated,
    open_total: open.reduce((t, c) => t + cents(c.total), 0) / 100,
    open_expected: open.reduce((t, c) => t + cents(c.expected), 0) / 100,
  };
}

/** Put a deal at an index in a stage's column. A new stage brings its default probability. */
export function moveCard(board: Board, dealId: number, to: StageKey, index: number): Board {
  const from = board.columns.find((c) => c.deals.some((d) => d.id === dealId));
  if (!from) return board;
  const card = from.deals.find((d) => d.id === dealId)!;
  const probability = stage(to).probability;
  const moved =
    from.stage === to
      ? card
      : {
          ...card,
          stage: to,
          probability,
          expected: Math.round(card.value * probability) / 100,
          late: isOpen(to) && card.late,
        };
  const columns = board.columns.map((c) => {
    const deals = c.deals.filter((d) => d.id !== dealId);
    if (c.stage === to) deals.splice(Math.max(0, Math.min(index, deals.length)), 0, moved);
    return { ...c, deals: deals.map((d, position) => ({ ...d, position })) };
  });
  return withTotals(columns);
}
