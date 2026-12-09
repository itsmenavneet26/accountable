import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';
import type { Dashboard } from '../../api/types';
import { ClosedChart, RevenueChart } from './charts';

type Months = Dashboard['months'];

const months: Months = [
  { month: '2026-01', revenue: 0, won: 0, lost: 1 },
  { month: '2026-02', revenue: 12_000, won: 1, lost: 0 },
  { month: '2026-03', revenue: 48_500, won: 2, lost: 1 },
  { month: '2026-04', revenue: 30_000, won: 1, lost: 2 },
];

/** jsdom has no layout, so give every element a size and a ResizeObserver that reports it. */
function giveElementsASize() {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(800);
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(340);
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(800);
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(340);
}

beforeEach(giveElementsASize);
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

test('the revenue chart describes every month for screen readers', () => {
  render(<RevenueChart months={months} />);
  expect(
    screen.getByRole('img', { name: 'Revenue won per month: Jan $0, Feb $12k, Mar $48.5k, Apr $30k' }),
  ).toBeInTheDocument();
});

test('the revenue chart labels the latest full month with its revenue', () => {
  const { container } = render(<RevenueChart months={months} />);
  expect(screen.getByText('$48.5k')).toBeInTheDocument();
  // One dot per month, the labelled month's larger than the rest.
  const dots = [...container.querySelectorAll('circle')].map((dot) => dot.getAttribute('r'));
  expect(dots).toEqual(['3', '3', '5', '3']);
});

test('the deals closed chart describes every month for screen readers', () => {
  render(<ClosedChart months={months} />);
  expect(
    screen.getByRole('img', {
      name: 'Deals won and lost per month: Jan 0 won, 1 lost; Feb 1 won, 0 lost; Mar 2 won, 1 lost; Apr 1 won, 2 lost',
    }),
  ).toBeInTheDocument();
});

test('moving to a month with the keyboard shows its revenue', async () => {
  const { container } = render(<RevenueChart months={months} />);
  const surface = container.querySelector('.recharts-surface');
  if (!surface) throw new Error('No chart drawn');
  // Focus lands on the first month; the arrow key moves to the second.
  fireEvent.focus(surface);
  fireEvent.keyDown(surface, { key: 'ArrowRight' });
  const tooltip = await screen.findByText('Feb 2026');
  expect(tooltip.closest('.chart-tooltip')).toHaveTextContent('Feb 2026$12,000');
});

test('moving to a month with the keyboard shows the deals won and lost', async () => {
  const { container } = render(<ClosedChart months={months} />);
  const surface = container.querySelector('.recharts-surface');
  if (!surface) throw new Error('No chart drawn');
  fireEvent.focus(surface);
  fireEvent.keyDown(surface, { key: 'ArrowRight' });
  const tooltip = await screen.findByText('Feb 2026');
  expect(tooltip.closest('.chart-tooltip')).toHaveTextContent('Feb 20261 won, 0 lost');
});
