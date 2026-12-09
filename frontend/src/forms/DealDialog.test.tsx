import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import type { Deal } from '../api/types';
import { renderApp } from '../test/render';
import { DealDialog } from './DealDialog';

test('the probability follows the stage, and a new deal starts at its column’s stage', async () => {
  renderApp(<DealDialog open onClose={() => {}} preset={{ stage: 'proposal' }} />, {
    '/organizations': [],
    '/contacts': [],
  });
  const stageSelect = screen.getByLabelText(/Stage/);
  const probability = screen.getByLabelText(/Probability of close/);
  expect(stageSelect).toHaveValue('proposal');
  expect(probability).toHaveValue('50');
  await userEvent.selectOptions(stageSelect, 'negotiation');
  expect(probability).toHaveValue('75');
});

test('saving with missing fields says how to fix them', async () => {
  renderApp(<DealDialog open onClose={() => {}} />, { '/organizations': [], '/contacts': [] });
  await userEvent.click(screen.getByRole('button', { name: 'Add deal' }));
  expect(await screen.findByText('Enter a name for the deal.')).toBeInTheDocument();
  expect(screen.getByText('Enter the value in dollars, or 0.')).toBeInTheDocument();
});

test('a field is checked when you leave it', async () => {
  renderApp(<DealDialog open onClose={() => {}} />, { '/organizations': [], '/contacts': [] });
  await userEvent.type(screen.getByLabelText(/Value in dollars/), '-3');
  await userEvent.tab();
  expect(await screen.findByText('Enter a value of zero or more, like 12500.')).toBeInTheDocument();
});

const pilot: Deal = {
  id: 5,
  name: 'Pilot',
  organization_id: null,
  organization_name: null,
  contact_id: 9,
  contact_name: 'Dana Smith',
  stage: 'qualified',
  value: 12500,
  probability: 30,
  expected: 3750,
  close_date: '2027-01-15',
  late: false,
  position: 0,
};

const contacts = [
  { id: 9, name: 'Dana Smith', organization_name: 'Acme Ltd' },
  { id: 11, name: 'Sam Lee', organization_name: null },
];

/** The changes the dialog sent to the backend, in order. */
function sentChanges(fetchSpy: { mock: { calls: Parameters<typeof fetch>[] } }) {
  return fetchSpy.mock.calls
    .filter(([, init]) => init?.method !== 'GET')
    .map(([url, init]) => ({ url: String(url), method: init?.method, body: JSON.parse(String(init?.body)) }));
}

test('a closed dialog shows nothing', () => {
  renderApp(<DealDialog open={false} onClose={() => {}} />);
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

test('adding a deal starts on the name, takes the preset links, and sends numbers', async () => {
  const onClose = vi.fn();
  renderApp(<DealDialog open onClose={onClose} preset={{ organization_id: 1, contact_id: 11 }} />, {
    '/organizations': [{ id: 1, name: 'Acme Ltd' }],
    '/contacts': contacts,
    '/deals': { ...pilot, timeline: [] },
  });
  const fetchSpy = vi.spyOn(globalThis, 'fetch');
  expect(screen.getByText('A potential sale.')).toBeInTheDocument();
  expect(screen.getByLabelText(/Name/)).toHaveFocus();
  expect(await screen.findByRole('option', { name: 'Dana Smith, Acme Ltd' })).toBeInTheDocument();
  expect(screen.getByRole('option', { name: 'Sam Lee' })).toBeInTheDocument();
  await waitFor(() => expect(screen.getByLabelText(/Organization/)).toHaveValue('1'));
  expect(screen.getByLabelText(/Main contact/)).toHaveValue('11');
  expect(screen.getByLabelText(/Stage/)).toHaveValue('new');

  await userEvent.type(screen.getByLabelText(/Name/), 'Rollout');
  await userEvent.type(screen.getByLabelText(/Value in dollars/), '$12,500');
  await userEvent.click(screen.getByRole('button', { name: 'Add deal' }));
  await waitFor(() => expect(onClose).toHaveBeenCalled());
  expect(sentChanges(fetchSpy)).toEqual([
    {
      url: '/api/deals',
      method: 'POST',
      body: {
        name: 'Rollout',
        organization_id: 1,
        contact_id: 11,
        stage: 'new',
        value: 12500,
        probability: 10,
        close_date: null,
      },
    },
  ]);
});

test('editing a deal starts from its details and saves the changes', async () => {
  const onClose = vi.fn();
  renderApp(<DealDialog open onClose={onClose} deal={pilot} />, {
    '/organizations': [],
    '/contacts': contacts,
    '/deals/5': { ...pilot, timeline: [] },
  });
  const fetchSpy = vi.spyOn(globalThis, 'fetch');
  expect(screen.getByRole('dialog', { name: 'Edit deal' })).toBeInTheDocument();
  expect(screen.getByText('Change the details of Pilot.')).toBeInTheDocument();
  await screen.findByRole('option', { name: 'Dana Smith, Acme Ltd' });
  expect(screen.getByLabelText(/Probability of close/)).toHaveValue('30');

  await userEvent.clear(screen.getByLabelText(/Probability of close/));
  await userEvent.type(screen.getByLabelText(/Probability of close/), '40');
  await userEvent.click(screen.getByRole('button', { name: 'Save deal' }));
  await waitFor(() => expect(onClose).toHaveBeenCalled());
  expect(sentChanges(fetchSpy)).toEqual([
    {
      url: '/api/deals/5',
      method: 'PATCH',
      body: {
        name: 'Pilot',
        organization_id: null,
        contact_id: 9,
        stage: 'qualified',
        value: 12500,
        probability: 40,
        close_date: '2027-01-15',
      },
    },
  ]);
});

test('a probability outside 0 to 100 says how to fix it', async () => {
  renderApp(<DealDialog open onClose={() => {}} />, { '/organizations': [], '/contacts': [] });
  const probability = screen.getByLabelText(/Probability of close/);
  expect(screen.getByText('Set by the stage')).toBeInTheDocument();
  await userEvent.clear(probability);
  await userEvent.type(probability, '150');
  await userEvent.tab();
  expect(await screen.findByText('Enter a whole number from 0 to 100.')).toBeInTheDocument();
  expect(screen.queryByText('Set by the stage')).not.toBeInTheDocument();
});

test('cancel and Escape close the dialog', async () => {
  const onClose = vi.fn();
  renderApp(<DealDialog open onClose={onClose} />, { '/organizations': [], '/contacts': [] });
  await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  await userEvent.keyboard('{Escape}');
  expect(onClose).toHaveBeenCalledTimes(2);
});
