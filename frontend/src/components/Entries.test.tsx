import { screen, within } from '@testing-library/react';
import type { Entry } from '../api/types';
import { renderApp } from '../test/render';
import { Timeline } from './Entries';

const entry = (over: Partial<Entry>): Entry => ({
  id: 1, kind: 'call', description: 'Called Dana', occurred_at: '2026-12-03T10:00:00', contact_id: 1, contact_name: 'Dana Lee',
  deal_id: null, deal_name: null, from_stage: null, to_stage: null, follow_up_date: null, follow_up_done: false,
  follow_up_state: null, follow_up_days: null, ...over,
});

test('activities have edit, delete and mark done; stage changes have nothing', () => {
  renderApp(
    <Timeline
      hide="contact"
      entries={[
        entry({ id: 1, follow_up_date: '2026-12-01', follow_up_state: 'overdue', follow_up_days: -3 }),
        entry({ id: 2, kind: 'stage_change', description: 'Moved from New to Qualified', deal_id: 4, deal_name: 'Pilot', from_stage: 'new', to_stage: 'qualified' }),
      ]}
    />,
  );
  const [activity, change] = screen.getAllByRole('listitem');
  expect(within(activity).getByRole('button', { name: 'Edit activity' })).toBeInTheDocument();
  expect(within(activity).getByRole('button', { name: 'Delete activity' })).toBeInTheDocument();
  expect(within(activity).getByRole('button', { name: 'Mark done' })).toBeInTheDocument();
  expect(within(activity).getByText('3 days overdue')).toBeInTheDocument();
  expect(within(change).queryAllByRole('button')).toHaveLength(0);
  expect(within(change).getByRole('link', { name: 'Pilot' })).toHaveAttribute('href', '/deals/4');
});

test('a done follow-up says so and has no mark done', () => {
  renderApp(<Timeline hide="deal" entries={[entry({ follow_up_date: '2026-12-01', follow_up_done: true, follow_up_state: 'done', follow_up_days: -3 })]} />);
  expect(screen.getByText('Follow-up done')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Mark done' })).not.toBeInTheDocument();
});
