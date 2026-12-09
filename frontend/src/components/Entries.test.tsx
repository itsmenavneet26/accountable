import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Entry } from '../api/types';
import { renderApp } from '../test/render';
import { Timeline } from './Entries';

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

test('activities have edit, delete and mark done; stage changes have nothing', () => {
  renderApp(
    <Timeline
      hide="contact"
      entries={[
        entry({ id: 1, follow_up_date: '2026-12-01', follow_up_state: 'overdue', follow_up_days: -3 }),
        entry({
          id: 2,
          kind: 'stage_change',
          description: 'Moved from New to Qualified',
          deal_id: 4,
          deal_name: 'Pilot',
          from_stage: 'new',
          to_stage: 'qualified',
        }),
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
  renderApp(
    <Timeline
      hide="deal"
      entries={[
        entry({ follow_up_date: '2026-12-01', follow_up_done: true, follow_up_state: 'done', follow_up_days: -3 }),
      ]}
    />,
  );
  expect(screen.getByText('Follow-up done')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Mark done' })).not.toBeInTheDocument();
});

test('an activity on a contact links to the contact, and a won stage change shows the trophy', () => {
  renderApp(
    <Timeline
      hide="deal"
      entries={[
        entry({ id: 1 }),
        entry({
          id: 2,
          kind: 'stage_change',
          description: 'Moved from Negotiation to Won',
          deal_id: 4,
          deal_name: 'Pilot',
          from_stage: 'negotiation',
          to_stage: 'won',
        }),
      ]}
    />,
  );
  const [activity, change] = screen.getAllByRole('listitem');
  expect(within(activity).getByRole('link', { name: 'Dana Lee' })).toHaveAttribute('href', '/contacts/1');
  expect(within(activity).getByLabelText('Call')).toBeInTheDocument();
  expect(within(change).getByLabelText('Stage change')).toBeInTheDocument();
  expect(within(change).queryByRole('link')).not.toBeInTheDocument();
});

test('follow-ups say when they are due', () => {
  renderApp(
    <Timeline
      hide="contact"
      entries={[
        entry({ id: 1, follow_up_date: '2026-12-09', follow_up_state: 'today', follow_up_days: 0 }),
        entry({ id: 2, follow_up_date: '2026-12-10', follow_up_state: 'soon', follow_up_days: 1 }),
        entry({ id: 3, follow_up_date: '2026-12-14', follow_up_state: 'soon', follow_up_days: 5 }),
      ]}
    />,
  );
  expect(screen.getByText('Follow-up today')).toHaveAttribute('title', '9 Dec 2026');
  expect(screen.getByText('Follow-up tomorrow')).toBeInTheDocument();
  expect(screen.getByText('Follow-up in 5 days')).toBeInTheDocument();
});

test('mark done marks the follow-up done', async () => {
  const { fetchMock } = renderApp(
    <Timeline hide="contact" entries={[entry({ id: 7, follow_up_date: '2026-12-10', follow_up_days: 1 })]} />,
    { '/activities/7': entry({ id: 7, follow_up_done: true }) },
  );
  await userEvent.click(screen.getByRole('button', { name: 'Mark done' }));
  await waitFor(() =>
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/activities/7',
      expect.objectContaining({ method: 'PATCH', body: JSON.stringify({ follow_up_done: true }) }),
    ),
  );
});

test('edit opens the activity form', async () => {
  renderApp(<Timeline hide="contact" entries={[entry({})]} />);
  await userEvent.click(screen.getByRole('button', { name: 'Edit activity' }));
  expect(screen.getByRole('dialog', { name: 'Edit activity' })).toBeInTheDocument();
  expect(screen.getByDisplayValue('Called Dana')).toBeInTheDocument();
  await userEvent.keyboard('{Escape}');
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

test('delete asks first, then deletes the activity', async () => {
  const { fetchMock } = renderApp(<Timeline hide="contact" entries={[entry({ id: 9 })]} />, { '/activities/9': {} });
  await userEvent.click(screen.getByRole('button', { name: 'Delete activity' }));
  const dialog = screen.getByRole('dialog', { name: 'Delete activity' });
  expect(within(dialog).getByText(/Deleting this call, “Called Dana”, can't be undone\./)).toBeInTheDocument();
  await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

  await userEvent.click(screen.getByRole('button', { name: 'Delete activity' }));
  await userEvent.keyboard('{Escape}');
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

  await userEvent.click(screen.getByRole('button', { name: 'Delete activity' }));
  await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete activity' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  expect(fetchMock).toHaveBeenCalledWith('/api/activities/9', expect.objectContaining({ method: 'DELETE' }));
});
