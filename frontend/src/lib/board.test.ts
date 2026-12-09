import type { Board, Deal } from '../api/types';
import { STAGES, type StageKey } from './stages';
import { moveCard, withTotals } from './board';

const deal = (id: number, stage: StageKey, value: number, probability: number): Deal => ({
  id,
  name: `Deal ${id}`,
  organization_id: null,
  organization_name: null,
  contact_id: null,
  contact_name: null,
  stage,
  value,
  probability,
  expected: (value * probability) / 100,
  close_date: null,
  late: false,
  position: 0,
});

function board(): Board {
  const deals = [
    deal(1, 'new', 1000, 10),
    deal(2, 'new', 2000, 10),
    deal(3, 'new', 3000, 10),
    deal(4, 'proposal', 4000, 60),
  ];
  return withTotals(
    STAGES.map((s) => ({
      stage: s.key,
      name: s.name,
      count: 0,
      total: 0,
      expected: 0,
      deals: deals.filter((d) => d.stage === s.key),
    })),
  );
}
const ids = (b: Board, s: StageKey) => b.columns.find((c) => c.stage === s)!.deals.map((d) => d.id);
const col = (b: Board, s: StageKey) => b.columns.find((c) => c.stage === s)!;

test('totals for each column and the open board', () => {
  const b = board();
  expect(col(b, 'new')).toMatchObject({ count: 3, total: 6000, expected: 600 });
  expect(b.open_total).toBe(10000);
  expect(b.open_expected).toBe(3000);
});

test('moving within a column to the top, middle and bottom', () => {
  expect(ids(moveCard(board(), 3, 'new', 0), 'new')).toEqual([3, 1, 2]);
  expect(ids(moveCard(board(), 1, 'new', 1), 'new')).toEqual([2, 1, 3]);
  expect(ids(moveCard(board(), 1, 'new', 2), 'new')).toEqual([2, 3, 1]);
  expect(ids(moveCard(board(), 1, 'new', 99), 'new')).toEqual([2, 3, 1]);
  expect(col(moveCard(board(), 3, 'new', 0), 'new').deals.map((d) => d.position)).toEqual([0, 1, 2]);
});

test('moving to another column takes its default probability and updates every total', () => {
  const b = moveCard(board(), 2, 'proposal', 1);
  expect(ids(b, 'new')).toEqual([1, 3]);
  expect(ids(b, 'proposal')).toEqual([4, 2]);
  const moved = col(b, 'proposal').deals[1];
  expect(moved).toMatchObject({ stage: 'proposal', probability: 50, expected: 1000 });
  expect(col(b, 'new')).toMatchObject({ count: 2, total: 4000, expected: 400 });
  expect(col(b, 'proposal')).toMatchObject({ count: 2, total: 6000, expected: 3400 });
  expect(b.open_total).toBe(10000);
  expect(b.open_expected).toBe(3800);
});

test('moving into Won or Lost takes the value out of the open totals', () => {
  const won = moveCard(board(), 4, 'won', 0);
  expect(col(won, 'won')).toMatchObject({ count: 1, total: 4000, expected: 4000 });
  expect(won.open_total).toBe(6000);
  expect(won.open_expected).toBe(600);
  const lost = moveCard(board(), 4, 'lost', 0);
  expect(col(lost, 'lost')).toMatchObject({ total: 4000, expected: 0 });
  expect(lost.open_expected).toBe(600);
});

test('a late deal stops being late in Won or Lost', () => {
  const b = board();
  b.columns[0].deals[0].late = true;
  expect(col(moveCard(b, 1, 'won', 0), 'won').deals[0].late).toBe(false);
  expect(col(moveCard(b, 1, 'qualified', 0), 'qualified').deals[0].late).toBe(true);
});
