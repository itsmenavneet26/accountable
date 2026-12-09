import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Entry } from '../../api/types';
import { renderApp } from '../../test/render';
import { FollowUps, RecentActivity } from './Lists';

const entry = (over: Partial<Entry>): Entry => ({
  id: 1,
  kind: 'call',
  description: 'Called Dana',
  occurred_at: '2026-12-03T10:00:00',
  contact_id: 1,
  contact_name: 'Dana Lee',
  deal_id: null,
  deal_name: null,
  from_stage: null,
  to_stage: null,
  follow_up_date: null,
  follow_up_done: false,
  follow_up_state: null,
  follow_up_days: null,
  ...over,
});

test('follow-ups say when each is due, with overdue ones flagged', () => {
  renderApp(
    <FollowUps
      entries={[
        entry({
          id: 1,
          description: 'Send the contract',
          follow_up_date: '2026-12-06',
          follow_up_state: 'overdue',
          follow_up_days: -3,
        }),
        entry({
          id: 2,
          description: 'Book the demo',
          follow_up_date: '2026-12-10',
          follow_up_state: 'soon',
          follow_up_days: 1,
        }),
      ]}
    />,
  );
  const [overdue, soon] = within(screen.getByRole('list', { name: 'Follow-ups' })).getAllByRole('listitem');
  expect(overdue).toHaveTextContent('Send the contract');
  expect(within(overdue).getByText('3 days overdue')).toHaveAttribute('title', '6 Dec 2026');
  expect(soon).toHaveTextContent('Book the demo');
  expect(within(soon).getByText('Tomorrow')).toHaveAttribute('title', '10 Dec 2026');
  expect(within(soon).queryByText(/overdue/)).not.toBeInTheDocument();
});

test('marking a follow-up done saves it', async () => {
  const followUp = entry({
    id: 7,
    description: 'Send the contract',
    follow_up_date: '2026-12-09',
    follow_up_state: 'today',
    follow_up_days: 0,
  });
  const { fetchMock } = renderApp(<FollowUps entries={[followUp]} />, {
    '/activities/7': { ...followUp, follow_up_done: true },
  });
  await userEvent.click(screen.getByRole('button', { name: 'Mark done: Send the contract' }));
  await waitFor(() =>
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/activities/7',
      expect.objectContaining({ method: 'PATCH', body: JSON.stringify({ follow_up_done: true }) }),
    ),
  );
});

test('with nothing to follow up, the list says how to add one', () => {
  renderApp(<FollowUps entries={[]} />);
  expect(screen.queryByRole('list')).not.toBeInTheDocument();
  expect(screen.getByText(/Nothing to follow up\./)).toBeInTheDocument();
});

test('recent activity shows each entry with its date', () => {
  renderApp(
    <RecentActivity
      entries={[
        entry({ id: 1, description: 'Called Dana', occurred_at: '2026-12-03T10:00:00' }),
        entry({
          id: 2,
          kind: 'stage_change',
          description: 'Moved from New to Qualified',
          contact_id: null,
          contact_name: null,
          deal_id: 4,
          deal_name: 'Pilot',
          from_stage: 'new',
          to_stage: 'qualified',
          occurred_at: '2026-12-01T09:00:00',
        }),
      ]}
    />,
  );
  const [call, change] = within(screen.getByRole('list', { name: 'Recent activity' })).getAllByRole('listitem');
  expect(call).toHaveTextContent('Called Dana');
  expect(call).toHaveTextContent('3 Dec 2026');
  expect(change).toHaveTextContent('Moved from New to Qualified');
  expect(within(change).getByRole('link', { name: 'Pilot' })).toHaveAttribute('href', '/deals/4');
  expect(change).toHaveTextContent('1 Dec 2026');
});

test('with no activity yet, recent activity says what will show', () => {
  renderApp(<RecentActivity entries={[]} />);
  expect(screen.queryByRole('list')).not.toBeInTheDocument();
  expect(screen.getByText(/will show here as they happen/)).toBeInTheDocument();
});
