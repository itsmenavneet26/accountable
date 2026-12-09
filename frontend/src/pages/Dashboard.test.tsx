import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, vi } from 'vitest';
import type { Dashboard as Figures } from '../api/types';
import { renderApp } from '../test/render';
import { Dashboard } from './Dashboard';

const figures = (over: Partial<Figures> = {}): Figures => ({
  today: '2026-12-09',
  revenue_won: 120_000,
  revenue_won_previous: 100_000,
  open_pipeline: 250_000,
  expected_revenue: 90_500,
  deals_won: 6,
  overdue_follow_ups: 2,
  months: [
    { month: '2026-10', revenue: 40_000, won: 2, lost: 1 },
    { month: '2026-11', revenue: 80_000, won: 4, lost: 0 },
    { month: '2026-12', revenue: 0, won: 0, lost: 0 },
  ],
  funnel: [
    { stage: 'new', value: 400_000, share_of_previous: null },
    { stage: 'qualified', value: 200_000, share_of_previous: 50 },
    { stage: 'proposal', value: 100_000, share_of_previous: 50 },
  ],
  recent_activity: [],
  follow_ups: [],
  ...over,
});

const noDeals = figures({
  revenue_won: 0,
  revenue_won_previous: 0,
  open_pipeline: 0,
  expected_revenue: 0,
  deals_won: 0,
  overdue_follow_ups: 0,
  months: [{ month: '2026-12', revenue: 0, won: 0, lost: 0 }],
  funnel: [{ stage: 'new', value: 0, share_of_previous: null }],
});

/** jsdom has no layout, so give every element a size and a ResizeObserver for the charts. */
beforeEach(() => {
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
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

test('shows a loading state, then the figures', async () => {
  renderApp(<Dashboard />, { '/dashboard': figures() });
  expect(screen.getByRole('status', { name: 'Loading' })).toBeInTheDocument();
  expect(await screen.findByTestId('revenue-won')).toHaveTextContent('$120,000');
  expect(screen.queryByRole('status', { name: 'Loading' })).not.toBeInTheDocument();
  expect(screen.getByTestId('open-pipeline')).toHaveTextContent('$250,000');
  expect(screen.getByTestId('expected-revenue')).toHaveTextContent('$90,500');
  expect(screen.getByTestId('deals-won')).toHaveTextContent('6');
  expect(screen.getByTestId('overdue-follow-ups')).toHaveTextContent('2');
  expect(screen.getByText('Up 20% on the 12 months before')).toBeInTheDocument();
  expect(screen.getByRole('img', { name: /^Revenue won per month: Oct \$40k/ })).toBeInTheDocument();
  expect(screen.getByRole('img', { name: /^Deals won and lost per month: Oct 2 won, 1 lost/ })).toBeInTheDocument();
});

test('the funnel shows each stage’s value and its share of the stage before', async () => {
  renderApp(<Dashboard />, { '/dashboard': figures() });
  const funnel = await screen.findByRole('list', { name: 'Sales funnel' });
  const [first, second, third] = within(funnel).getAllByRole('listitem');
  expect(first).toHaveTextContent('New$400k');
  expect(first).not.toHaveTextContent('%');
  expect(second).toHaveTextContent('Qualified$200k50% of New');
  expect(third).toHaveTextContent('Proposal$100k50% of Qualified');
});

test.each([
  [80_000, 100_000, 'Down 20% on the 12 months before'],
  [100_000, 100_000, 'The same as the 12 months before'],
])('revenue of %i against %i reads “%s”', async (now, before, line) => {
  renderApp(<Dashboard />, { '/dashboard': figures({ revenue_won: now, revenue_won_previous: before }) });
  expect(await screen.findByText(line)).toBeInTheDocument();
});

test('with no deals yet, each panel says what will show there', async () => {
  renderApp(<Dashboard />, { '/dashboard': noDeals });
  expect(await screen.findByTestId('revenue-won')).toHaveTextContent('$0');
  expect(screen.queryByText(/the 12 months before/)).not.toBeInTheDocument();
  expect(screen.getByText(/once you win your first deal/)).toBeInTheDocument();
  expect(screen.getByText(/once you add deals/)).toBeInTheDocument();
  expect(screen.getByText('Deals won and lost each month will show here.')).toBeInTheDocument();
  expect(screen.queryByRole('img')).not.toBeInTheDocument();
  expect(screen.queryByRole('list', { name: 'Sales funnel' })).not.toBeInTheDocument();
});

test('when the dashboard can’t load, it says why and can try again', async () => {
  const { fetchMock } = renderApp(<Dashboard />);
  const alert = await screen.findByRole('alert');
  expect(alert).toHaveTextContent("The dashboard couldn't be loaded. No mock for /dashboard");
  const calls = fetchMock.mock.calls.length;
  await userEvent.click(within(alert).getByRole('button', { name: 'Try again' }));
  await waitFor(() => expect(fetchMock.mock.calls.length).toBeGreaterThan(calls));
});

test('Add deal opens the new deal form', async () => {
  renderApp(<Dashboard />, { '/dashboard': figures(), '/organizations': [], '/contacts': [] });
  await screen.findByTestId('revenue-won');
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Add deal' }));
  const dialog = await screen.findByRole('dialog');
  await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
});
