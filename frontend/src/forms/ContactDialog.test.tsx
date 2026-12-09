import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import type { Contact } from '../api/types';
import { renderApp } from '../test/render';
import { ContactDialog } from './ContactDialog';

const organizations = [
  { id: 1, name: 'Acme Ltd' },
  { id: 2, name: 'Globex' },
];

const dana: Contact = {
  id: 9,
  first_name: 'Dana',
  last_name: 'Smith',
  name: 'Dana Smith',
  email: 'dana@acme.com',
  phone: '555 0100',
  job_title: 'Buyer',
  organization_id: 1,
  organization_name: 'Acme Ltd',
  status: 'qualified',
};

/** The changes the dialog sent to the backend, in order. */
function sentChanges(fetchSpy: { mock: { calls: Parameters<typeof fetch>[] } }) {
  return fetchSpy.mock.calls
    .filter(([, init]) => init?.method !== 'GET')
    .map(([url, init]) => ({ url: String(url), method: init?.method, body: JSON.parse(String(init?.body)) }));
}

test('a closed dialog shows nothing', () => {
  renderApp(<ContactDialog open={false} onClose={() => {}} />);
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

test('adding a contact from an organization starts in that organization, as a lead', async () => {
  const onClose = vi.fn();
  renderApp(<ContactDialog open onClose={onClose} organizationId={2} />, {
    '/organizations': organizations,
    '/contacts': { ...dana, id: 10 },
  });
  const fetchSpy = vi.spyOn(globalThis, 'fetch');
  expect(screen.getByRole('dialog', { name: 'Add contact' })).toBeInTheDocument();
  expect(screen.getByLabelText(/First name/)).toHaveFocus();
  expect(await screen.findByRole('option', { name: 'Globex' })).toBeInTheDocument();
  await waitFor(() => expect(screen.getByLabelText(/Organization/)).toHaveValue('2'));
  expect(screen.getByLabelText(/Status/)).toHaveValue('lead');

  await userEvent.type(screen.getByLabelText(/Last name/), 'Jones');
  await userEvent.click(screen.getByRole('button', { name: 'Add contact' }));
  await waitFor(() => expect(onClose).toHaveBeenCalled());
  expect(sentChanges(fetchSpy)).toEqual([
    {
      url: '/api/contacts',
      method: 'POST',
      body: {
        first_name: '',
        last_name: 'Jones',
        email: '',
        phone: '',
        job_title: '',
        organization_id: 2,
        status: 'lead',
      },
    },
  ]);
});

test('a contact needs a last name and a real email address', async () => {
  renderApp(<ContactDialog open onClose={() => {}} />, { '/organizations': [] });
  await userEvent.type(screen.getByLabelText(/Email/), 'dana@');
  await userEvent.tab();
  expect(await screen.findByText('Enter an email address like name@company.com.')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Add contact' }));
  expect(await screen.findByText('Enter the last name.')).toBeInTheDocument();
});

test('editing a contact starts from their details and can take them out of their organization', async () => {
  const onClose = vi.fn();
  renderApp(<ContactDialog open onClose={onClose} contact={dana} />, {
    '/organizations': organizations,
    '/contacts/9': { ...dana, timeline: [] },
  });
  const fetchSpy = vi.spyOn(globalThis, 'fetch');
  expect(screen.getByRole('dialog', { name: 'Edit contact' })).toBeInTheDocument();
  expect(screen.getByText('Change the details of Dana Smith.')).toBeInTheDocument();
  await screen.findByRole('option', { name: 'Acme Ltd' });
  expect(screen.getByLabelText(/Status/)).toHaveValue('qualified');

  await userEvent.selectOptions(screen.getByLabelText(/Organization/), 'No organization');
  await userEvent.click(screen.getByRole('button', { name: 'Save contact' }));
  await waitFor(() => expect(onClose).toHaveBeenCalled());
  expect(sentChanges(fetchSpy)).toEqual([
    {
      url: '/api/contacts/9',
      method: 'PATCH',
      body: {
        first_name: 'Dana',
        last_name: 'Smith',
        email: 'dana@acme.com',
        phone: '555 0100',
        job_title: 'Buyer',
        organization_id: null,
        status: 'qualified',
      },
    },
  ]);
});

test('cancel and Escape close the dialog', async () => {
  const onClose = vi.fn();
  renderApp(<ContactDialog open onClose={onClose} />, { '/organizations': [] });
  await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  await userEvent.keyboard('{Escape}');
  expect(onClose).toHaveBeenCalledTimes(2);
});
