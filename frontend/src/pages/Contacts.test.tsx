import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useLocation } from 'react-router';
import type { Contact } from '../api/types';
import { renderApp } from '../test/render';
import { Contacts } from './Contacts';

const contact = (over: Partial<Contact>): Contact => ({
  id: 1,
  first_name: 'Dana',
  last_name: 'Lee',
  name: 'Dana Lee',
  email: 'dana@acme.test',
  phone: '555-0100',
  job_title: 'Buyer',
  organization_id: 1,
  organization_name: 'Acme',
  status: 'lead',
  ...over,
});

const contacts = [
  contact({}),
  contact({
    id: 2,
    first_name: 'Ana',
    last_name: 'Zed',
    name: 'Ana Zed',
    status: 'customer',
    organization_id: null,
    organization_name: null,
  }),
  contact({ id: 3, first_name: 'Bo', last_name: 'Kim', name: 'Bo Kim', status: 'qualified' }),
];

function Location() {
  return <p data-testid="location">{useLocation().pathname}</p>;
}

const names = () =>
  within(screen.getByRole('table', { name: 'Contacts' }))
    .getAllByRole('row')
    .slice(1)
    .map((row) => within(row).getAllByRole('cell')[0].textContent);

async function closeDialog(name: string) {
  const dialog = await screen.findByRole('dialog', { name });
  await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
}

test('lists contacts and sorts names by last name and statuses in funnel order', async () => {
  renderApp(<Contacts />, { '/contacts': contacts, '/organizations': [] });
  expect(await screen.findByRole('table', { name: 'Contacts' })).toBeInTheDocument();
  expect(names()).toEqual(['Dana Lee', 'Ana Zed', 'Bo Kim']);

  await userEvent.click(screen.getByRole('button', { name: 'Name' }));
  expect(names()).toEqual(['Bo Kim', 'Dana Lee', 'Ana Zed']);

  await userEvent.click(screen.getByRole('button', { name: 'Status' }));
  expect(names()).toEqual(['Dana Lee', 'Bo Kim', 'Ana Zed']);
});

test('filters by status, and says when nothing has that status', async () => {
  renderApp(<Contacts />, { '/contacts': [contact({})], '/organizations': [] });
  await screen.findByRole('table', { name: 'Contacts' });
  const filters = screen.getByRole('group', { name: 'Filter by status' });

  await userEvent.click(within(filters).getByRole('button', { name: 'Customer' }));
  expect(within(filters).getByRole('button', { name: 'Customer' })).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByText('No contacts with this status match.')).toBeInTheDocument();

  await userEvent.click(within(filters).getByRole('button', { name: 'All' }));
  expect(names()).toEqual(['Dana Lee']);
});

test('opening a row goes to the contact', async () => {
  renderApp(
    <>
      <Contacts />
      <Location />
    </>,
    { '/contacts': contacts, '/organizations': [] },
  );
  await userEvent.click(await screen.findByText('Ana Zed'));
  expect(screen.getByTestId('location')).toHaveTextContent('/contacts/2');
});

test('add, edit and delete open their dialogs, and cancelling closes them', async () => {
  renderApp(<Contacts />, {
    '/contacts': contacts,
    '/organizations': [],
    '/contacts/1/delete-impact': {},
  });
  await screen.findByRole('table', { name: 'Contacts' });

  await userEvent.click(screen.getByRole('button', { name: 'Add contact' }));
  await closeDialog('Add contact');

  await userEvent.click(screen.getByRole('button', { name: 'Edit Dana Lee' }));
  await closeDialog('Edit contact');

  await userEvent.click(screen.getByRole('button', { name: 'Delete Dana Lee' }));
  const dialog = await screen.findByRole('dialog', { name: 'Delete contact' });
  expect(await within(dialog).findByText(/Nothing else is linked to it/)).toBeInTheDocument();
  await closeDialog('Delete contact');
});

test('with no contacts yet, it invites you to add the first one', async () => {
  renderApp(<Contacts />, { '/contacts': [], '/organizations': [] });
  await userEvent.click(await screen.findByRole('button', { name: 'Add your first contact' }));
  await closeDialog('Add contact');
});

test('a failed load says why and can be retried', async () => {
  const { fetchMock } = renderApp(<Contacts />, { '/organizations': [] });
  expect(await screen.findByRole('alert')).toHaveTextContent("The contacts couldn't be loaded. No mock for /contacts");
  const calls = fetchMock.mock.calls.filter(([url]) => url === '/api/contacts').length;
  await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
  await waitFor(() =>
    expect(fetchMock.mock.calls.filter(([url]) => url === '/api/contacts').length).toBeGreaterThan(calls),
  );
});

test('shows a loading state first', () => {
  renderApp(<Contacts />, { '/contacts': contacts, '/organizations': [] });
  expect(screen.getByRole('status', { name: 'Loading' })).toBeInTheDocument();
});
