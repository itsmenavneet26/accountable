import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import type { Entry } from '../api/types';
import { renderApp } from '../test/render';
import { ActivityDialog } from './ActivityDialog';

const clock = { today: '2026-12-04', now: '2026-12-04T10:30:00' };

const call: Entry = {
  id: 4,
  kind: 'call',
  description: 'Called about the pilot',
  occurred_at: '2026-12-01T09:15:00',
  contact_id: 9,
  contact_name: 'Dana Smith',
  deal_id: null,
  deal_name: null,
  from_stage: null,
  to_stage: null,
  follow_up_date: '2026-12-08',
  follow_up_done: false,
  follow_up_state: 'later',
  follow_up_days: 4,
};

/** The changes the dialog sent to the backend, in order. */
function sentChanges(fetchSpy: { mock: { calls: Parameters<typeof fetch>[] } }) {
  return fetchSpy.mock.calls
    .filter(([, init]) => init?.method !== 'GET')
    .map(([url, init]) => ({ url: String(url), method: init?.method, body: JSON.parse(String(init?.body)) }));
}

test('a closed dialog shows nothing', () => {
  renderApp(<ActivityDialog open={false} onClose={() => {}} />);
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

test('logging an activity starts on the description, as a note at the current time', async () => {
  const onClose = vi.fn();
  renderApp(<ActivityDialog open onClose={onClose} target={{ contact_id: 9 }} targetName="Dana Smith" />, {
    '/clock': clock,
    '/activities': call,
  });
  const fetchSpy = vi.spyOn(globalThis, 'fetch');
  expect(screen.getByRole('dialog', { name: 'Log activity' })).toBeInTheDocument();
  expect(screen.getByText(/A note, call or email with Dana Smith\./)).toBeInTheDocument();
  expect(screen.getByLabelText(/Description/)).toHaveFocus();
  expect(screen.getByRole('radio', { name: 'Note' })).toBeChecked();
  await waitFor(() => expect(screen.getByLabelText(/When/)).toHaveValue('2026-12-04T10:30'));
  expect(screen.queryByRole('checkbox', { name: 'Follow-up done' })).not.toBeInTheDocument();

  await userEvent.click(screen.getByRole('radio', { name: 'Email' }));
  await userEvent.type(screen.getByLabelText(/Description/), 'Sent the proposal');
  await userEvent.click(screen.getByRole('button', { name: 'Log activity' }));
  await waitFor(() => expect(onClose).toHaveBeenCalled());
  expect(sentChanges(fetchSpy)).toEqual([
    {
      url: '/api/activities',
      method: 'POST',
      body: {
        kind: 'email',
        description: 'Sent the proposal',
        occurred_at: '2026-12-04T10:30',
        follow_up_date: null,
        contact_id: 9,
      },
    },
  ]);
});

test('an activity needs a description', async () => {
  renderApp(<ActivityDialog open onClose={() => {}} target={{ deal_id: 2 }} targetName="Pilot" />, {
    '/clock': clock,
  });
  await userEvent.click(screen.getByRole('button', { name: 'Log activity' }));
  expect(await screen.findByText('Describe what happened, or what needs doing.')).toBeInTheDocument();
});

test('editing an activity with a follow-up can mark the follow-up done', async () => {
  const onClose = vi.fn();
  renderApp(<ActivityDialog open onClose={onClose} activity={call} />, { '/clock': clock, '/activities/4': call });
  const fetchSpy = vi.spyOn(globalThis, 'fetch');
  expect(screen.getByRole('dialog', { name: 'Edit activity' })).toBeInTheDocument();
  expect(screen.getByRole('radio', { name: 'Call' })).toBeChecked();
  expect(screen.getByLabelText(/When/)).toHaveValue('2026-12-01T09:15');

  await userEvent.click(screen.getByRole('checkbox', { name: 'Follow-up done' }));
  await userEvent.click(screen.getByRole('button', { name: 'Save activity' }));
  await waitFor(() => expect(onClose).toHaveBeenCalled());
  expect(sentChanges(fetchSpy)).toEqual([
    {
      url: '/api/activities/4',
      method: 'PATCH',
      body: {
        kind: 'call',
        description: 'Called about the pilot',
        occurred_at: '2026-12-01T09:15',
        follow_up_date: '2026-12-08',
        follow_up_done: true,
      },
    },
  ]);
});

test('removing the follow-up date hides the done box and sends it as not done', async () => {
  const onClose = vi.fn();
  renderApp(<ActivityDialog open onClose={onClose} activity={{ ...call, follow_up_done: true }} />, {
    '/clock': clock,
    '/activities/4': call,
  });
  const fetchSpy = vi.spyOn(globalThis, 'fetch');
  expect(screen.getByRole('checkbox', { name: 'Follow-up done' })).toBeChecked();

  await userEvent.clear(screen.getByLabelText(/Follow-up date/));
  expect(screen.queryByRole('checkbox', { name: 'Follow-up done' })).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Save activity' }));
  await waitFor(() => expect(onClose).toHaveBeenCalled());
  expect(sentChanges(fetchSpy)[0].body).toMatchObject({ follow_up_date: null, follow_up_done: false });
});

test('cancel and Escape close the dialog', async () => {
  const onClose = vi.fn();
  renderApp(<ActivityDialog open onClose={onClose} activity={call} />, { '/clock': clock });
  await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  await userEvent.keyboard('{Escape}');
  expect(onClose).toHaveBeenCalledTimes(2);
});
