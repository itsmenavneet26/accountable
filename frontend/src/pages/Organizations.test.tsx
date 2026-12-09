import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useLocation } from 'react-router';
import type { Organization } from '../api/types';
import { renderApp } from '../test/render';
import { Organizations } from './Organizations';

const organization: Organization = {
  id: 1,
  name: 'Acme',
  website: 'acme.test',
  industry: 'Manufacturing',
  notes: '',
  contact_count: 3,
  open_deal_count: 2,
  open_value: 40000,
};

function Location() {
  return <p data-testid="location">{useLocation().pathname}</p>;
}

async function closeDialog(name: string) {
  const dialog = await screen.findByRole('dialog', { name });
  await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
}

const responses = { '/organizations': [organization], '/organizations/1/delete-impact': {} };

test('shows each organization with its counts and open pipeline, and opens it', async () => {
  renderApp(
    <>
      <Organizations />
      <Location />
    </>,
    responses,
  );
  const table = await screen.findByRole('table', { name: 'Organizations' });
  const row = within(table).getAllByRole('row')[1];
  expect(
    within(row)
      .getAllByRole('cell')
      .map((c) => c.textContent),
  ).toEqual(['Acme', 'Manufacturing', 'acme.test', '3', '2', '$40,000', '']);
  await userEvent.click(within(row).getByText('Acme'));
  expect(screen.getByTestId('location')).toHaveTextContent('/organizations/1');
});

test('add, edit and delete open their dialogs, and cancelling closes them', async () => {
  renderApp(<Organizations />, responses);
  await screen.findByRole('table', { name: 'Organizations' });

  await userEvent.click(screen.getByRole('button', { name: 'Add organization' }));
  await closeDialog('Add organization');

  await userEvent.click(screen.getByRole('button', { name: 'Edit Acme' }));
  await closeDialog('Edit organization');

  await userEvent.click(screen.getByRole('button', { name: 'Delete Acme' }));
  await closeDialog('Delete organization');
});

test('with no organizations yet, it invites you to add the first one', async () => {
  renderApp(<Organizations />, { '/organizations': [] });
  await userEvent.click(await screen.findByRole('button', { name: 'Add your first organization' }));
  await closeDialog('Add organization');
});

test('a failed load says why and can be retried', async () => {
  const { fetchMock } = renderApp(<Organizations />);
  expect(await screen.findByRole('alert')).toHaveTextContent(
    "The organizations couldn't be loaded. No mock for /organizations",
  );
  const count = () => fetchMock.mock.calls.filter(([url]) => url === '/api/organizations').length;
  const before = count();
  await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
  await waitFor(() => expect(count()).toBeGreaterThan(before));
});
