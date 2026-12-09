import { render, screen } from '@testing-library/react';
import type { Board } from '../../api/types';
import { STAGES } from '../../lib/stages';
import { Summary } from './Summary';

const boardWith = (totals: Partial<Record<string, number>>, open_total: number): Board => ({
  columns: STAGES.map((s) => ({
    stage: s.key,
    name: s.name,
    count: totals[s.key] ? 1 : 0,
    total: totals[s.key] ?? 0,
    expected: 0,
    deals: [],
  })),
  open_total,
  open_expected: open_total / 2,
});

test('shows the open pipeline, expected revenue and the split by open stage', () => {
  render(<Summary board={boardWith({ new: 25000, proposal: 75000, won: 50000 }, 100000)} />);
  expect(screen.getByTestId('board-total')).toHaveTextContent('$100,000');
  expect(screen.getByTestId('board-expected')).toHaveTextContent('$50,000');
  expect(screen.getByRole('img', { name: 'New 25%, Proposal 75%' })).toBeInTheDocument();
});

test('says what to do when there are no open deals', () => {
  render(<Summary board={boardWith({ won: 50000 }, 0)} />);
  expect(screen.getByText(/No open deals yet/)).toBeInTheDocument();
  expect(screen.queryByRole('img')).not.toBeInTheDocument();
});
