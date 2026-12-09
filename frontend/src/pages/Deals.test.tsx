import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useLocation } from 'react-router';
import type { Deal } from '../api/types';
import { renderApp } from '../test/render';
import { Deals } from './Deals';

const deal = (over: Partial<Deal>): Deal => ({
  id: 1,
  name: 'Pilot',
  organization_id: 1,
  organization_name: 'Acme',
  contact_id: 1,
  contact_name: 'Dana Lee',
  stage: 'proposal',
  value: 12500,
  probability: 50,
  expected: 6250,
  close_date: '2026-11-30',
  late: true,
  position: 0,
  ...over,
});

const deals = [
  deal({}),
  deal({
    id: 2,
    name: 'Rollout',
    stage: 'new',
    organization_id: null,
    organization_name: null,
    contact_id: null,
    contact_name: null,
    close_date: null,
    late: false,
  }),
];

function Location() {
  return <p data-testid="location">{useLocation().pathname}</p>;
}

const rows = () =>
  within(screen.getByRole('table', { name: 'Deals' }))
    .getAllByRole('row')
    .slice(1);

async function closeDialog(name: string) {
  const dialog = await screen.findByRole('dialog', { name });
  await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
}

const responses = { '/deals': deals, '/organizations': [], '/contacts': [], '/deals/1/delete-impact': {} };

test('shows each deal with its stage, value, probability and close date, and marks late deals', async () => {
  renderApp(<Deals />, responses);
  await screen.findByRole('table', { name: 'Deals' });
  const [pilot, rollout] = rows();
  expect(within(pilot).getByText('Pilot')).toBeInTheDocument();
  expect(within(pilot).getByText('Acme')).toBeInTheDocument();
  expect(within(pilot).getByText('Dana Lee')).toBeInTheDocument();
  expect(within(pilot).getByText('Proposal')).toBeInTheDocument();
  expect(within(pilot).getByText('$12,500')).toBeInTheDocument();
  expect(within(pilot).getByText('50%')).toBeInTheDocument();
  expect(within(pilot).getByText('30 Nov 2026')).toBeInTheDocument();
  expect(within(pilot).getByText('Overdue')).toBeInTheDocument();
  expect(within(rollout).queryByText('Overdue')).not.toBeInTheDocument();
});

const names = () => rows().map((r) => within(r).getAllByRole('cell')[0].textContent);

test('sorts stages in pipeline order', async () => {
  renderApp(<Deals />, responses);
  await screen.findByRole('table', { name: 'Deals' });
  await userEvent.click(screen.getByRole('button', { name: 'Stage' }));
  expect(names()).toEqual(['Rollout', 'Pilot']);
});

test('sorts by close date, with undated deals first', async () => {
  renderApp(<Deals />, responses);
  await screen.findByRole('table', { name: 'Deals' });
  await userEvent.click(screen.getByRole('button', { name: 'Close date' }));
  expect(names()).toEqual(['Rollout', 'Pilot']);
});

test('opening a row goes to the deal', async () => {
  renderApp(
    <>
      <Deals />
      <Location />
    </>,
    responses,
  );
  await userEvent.click(await screen.findByText('Rollout'));
  expect(screen.getByTestId('location')).toHaveTextContent('/deals/2');
});

test('add, edit and delete open their dialogs, and cancelling closes them', async () => {
  renderApp(<Deals />, responses);
  await screen.findByRole('table', { name: 'Deals' });

  await userEvent.click(screen.getByRole('button', { name: 'Add deal' }));
  await closeDialog('Add deal');

  await userEvent.click(screen.getByRole('button', { name: 'Edit Pilot' }));
  await closeDialog('Edit deal');

  await userEvent.click(screen.getByRole('button', { name: 'Delete Pilot' }));
  await closeDialog('Delete deal');
});

test('with no deals yet, it invites you to add the first one', async () => {
  renderApp(<Deals />, { ...responses, '/deals': [] });
  await userEvent.click(await screen.findByRole('button', { name: 'Add your first deal' }));
  await closeDialog('Add deal');
});

test('a failed load says why and can be retried', async () => {
  const { fetchMock } = renderApp(<Deals />, { '/organizations': [], '/contacts': [] });
  expect(await screen.findByRole('alert')).toHaveTextContent("The deals couldn't be loaded. No mock for /deals");
  const count = () => fetchMock.mock.calls.filter(([url]) => url === '/api/deals').length;
  const before = count();
  await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
  await waitFor(() => expect(count()).toBeGreaterThan(before));
});
