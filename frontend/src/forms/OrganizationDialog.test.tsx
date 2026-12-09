import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import type { Organization } from '../api/types';
import { renderApp } from '../test/render';
import { OrganizationDialog } from './OrganizationDialog';

const acme: Organization = {
  id: 3,
  name: 'Acme Ltd',
  website: 'acme.com',
  industry: 'Retail',
  notes: '',
  contact_count: 0,
  open_deal_count: 0,
  open_value: 0,
};

/** The changes the dialog sent to the backend, in order. */
function sentChanges(fetchSpy: { mock: { calls: Parameters<typeof fetch>[] } }) {
  return fetchSpy.mock.calls
    .filter(([, init]) => init?.method !== 'GET')
    .map(([url, init]) => ({ url: String(url), method: init?.method, body: JSON.parse(String(init?.body)) }));
}

test('a closed dialog shows nothing', () => {
  renderApp(<OrganizationDialog open={false} onClose={() => {}} />);
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

test('adding an organization starts on the name, checks it, then saves and reports the new organization', async () => {
  const onClose = vi.fn();
  const onSaved = vi.fn();
  renderApp(<OrganizationDialog open onClose={onClose} onSaved={onSaved} />, {
    '/organizations': { ...acme, timeline: [] },
  });
  const fetchSpy = vi.spyOn(globalThis, 'fetch');
  expect(screen.getByRole('dialog', { name: 'Add organization' })).toBeInTheDocument();
  expect(screen.getByLabelText(/Name/)).toHaveFocus();

  await userEvent.click(screen.getByRole('button', { name: 'Add organization' }));
  expect(await screen.findByText('Enter the organization’s name.')).toBeInTheDocument();

  await userEvent.type(screen.getByLabelText(/Name/), 'Acme Ltd');
  await userEvent.type(screen.getByLabelText(/Website/), 'acme.com');
  await userEvent.click(screen.getByRole('button', { name: 'Add organization' }));
  await waitFor(() => expect(onSaved).toHaveBeenCalledWith(expect.objectContaining({ id: 3 })));
  expect(onClose).toHaveBeenCalled();
  expect(sentChanges(fetchSpy)).toEqual([
    {
      url: '/api/organizations',
      method: 'POST',
      body: { name: 'Acme Ltd', industry: '', website: 'acme.com', notes: '' },
    },
  ]);
});

test('editing an organization starts from its details and saves the changes', async () => {
  const onClose = vi.fn();
  renderApp(<OrganizationDialog open onClose={onClose} organization={acme} />, {
    '/organizations/3': { ...acme, timeline: [] },
  });
  const fetchSpy = vi.spyOn(globalThis, 'fetch');
  expect(screen.getByRole('dialog', { name: 'Edit organization' })).toBeInTheDocument();
  expect(screen.getByText('Change the details of Acme Ltd.')).toBeInTheDocument();
  expect(screen.getByLabelText(/Industry/)).toHaveValue('Retail');

  await userEvent.type(screen.getByLabelText(/Notes/), 'Annual renewal');
  await userEvent.click(screen.getByRole('button', { name: 'Save organization' }));
  await waitFor(() => expect(onClose).toHaveBeenCalled());
  expect(sentChanges(fetchSpy)).toEqual([
    {
      url: '/api/organizations/3',
      method: 'PATCH',
      body: { name: 'Acme Ltd', industry: 'Retail', website: 'acme.com', notes: 'Annual renewal' },
    },
  ]);
});

test('cancel and Escape close the dialog without saving', async () => {
  const onClose = vi.fn();
  renderApp(<OrganizationDialog open onClose={onClose} />);
  await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  await userEvent.keyboard('{Escape}');
  expect(onClose).toHaveBeenCalledTimes(2);
});

test('a save the server refuses keeps the dialog open', async () => {
  const onClose = vi.fn();
  renderApp(<OrganizationDialog open onClose={onClose} />);
  const fetchSpy = vi.spyOn(globalThis, 'fetch');
  await userEvent.type(screen.getByLabelText(/Name/), 'Acme Ltd');
  await userEvent.click(screen.getByRole('button', { name: 'Add organization' }));
  await waitFor(() => expect(sentChanges(fetchSpy)).toHaveLength(1));
  await waitFor(() => expect(screen.getByRole('button', { name: 'Add organization' })).toBeEnabled());
  expect(onClose).not.toHaveBeenCalled();
});
