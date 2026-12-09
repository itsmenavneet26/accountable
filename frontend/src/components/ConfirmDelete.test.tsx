import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router';
import { vi } from 'vitest';
import { renderApp } from '../test/render';
import { ConfirmDelete, impactText } from './ConfirmDelete';

test('the impact text uses the real counts', () => {
  expect(impactText('organizations', { contacts: 5, deals: 3 })).toBe(
    'Its 5 contacts and 3 deals are kept without an organization.',
  );
  expect(impactText('organizations', { contacts: 1, deals: 0 })).toBe('Its 1 contact is kept without an organization.');
  expect(impactText('organizations', { contacts: 0, deals: 0 })).toBe('Nothing else is linked to it.');
  expect(impactText('contacts', { activities: 4, deals: 2 })).toBe(
    'Its 4 activities are deleted. Its 2 deals are kept without a main contact.',
  );
  expect(impactText('contacts', { activities: 0, deals: 1 })).toBe('Its 1 deal is kept without a main contact.');
  expect(impactText('deals', { activities: 6, stage_changes: 3 })).toBe(
    'Its 6 activities and stage history are deleted.',
  );
  expect(impactText('deals', { activities: 1, stage_changes: 0 })).toBe('Its 1 activity is deleted.');
  expect(impactText('deals', { activities: 0, stage_changes: 2 })).toBe('Its stage history is deleted.');
});

test('the dialog names the record and says what happens to linked records', async () => {
  renderApp(<ConfirmDelete kind="organizations" record={{ id: 7, name: 'Acme Ltd' }} onClose={() => {}} />, {
    '/organizations/7/delete-impact': { contacts: 5, deals: 3 },
  });
  expect(screen.getByRole('dialog', { name: 'Delete organization' })).toBeInTheDocument();
  expect(await screen.findByText(/Its 5 contacts and 3 deals are kept without an organization\./)).toBeInTheDocument();
  expect(screen.getByText('Acme Ltd')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Delete organization' })).toBeEnabled();
});

function renderDialog(props: { onClose?: () => void; goTo?: string }, responses: Record<string, unknown>) {
  const onClose = props.onClose ?? vi.fn();
  const result = renderApp(
    <Routes>
      <Route
        path="/"
        element={<ConfirmDelete kind="deals" record={{ id: 3, name: 'Pilot' }} onClose={onClose} goTo={props.goTo} />}
      />
      <Route path="/deals" element={<p>Deals page</p>} />
    </Routes>,
    responses,
  );
  return { ...result, onClose };
}

test('deleting closes the dialog and goes where it was asked to', async () => {
  const { onClose, fetchMock } = renderDialog(
    { goTo: '/deals' },
    { '/deals/3/delete-impact': { activities: 0, stage_changes: 0 }, '/deals/3': {} },
  );
  expect(await screen.findByText(/Nothing else is linked to it\./)).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Delete deal' }));
  expect(await screen.findByText('Deals page')).toBeInTheDocument();
  expect(onClose).toHaveBeenCalled();
  expect(fetchMock).toHaveBeenCalledWith('/api/deals/3', expect.objectContaining({ method: 'DELETE' }));
});

test('cancel closes the dialog without deleting', async () => {
  const { onClose, fetchMock } = renderDialog({}, { '/deals/3/delete-impact': { activities: 1, stage_changes: 0 } });
  await screen.findByText(/Its 1 activity is deleted\./);
  await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(onClose).toHaveBeenCalled();
  expect(fetchMock).not.toHaveBeenCalledWith('/api/deals/3', expect.anything());
});

test('Escape closes the dialog', async () => {
  const { onClose } = renderDialog({}, { '/deals/3/delete-impact': {} });
  await userEvent.keyboard('{Escape}');
  expect(onClose).toHaveBeenCalled();
});

test('while checking, and if checking fails, deleting is not offered', async () => {
  renderDialog({}, {});
  expect(screen.getByText(/Checking what is linked to it\./)).toBeInTheDocument();
  await waitFor(() => expect(screen.queryByText(/Checking what is linked to it\./)).not.toBeInTheDocument());
  expect(screen.getByRole('button', { name: 'Delete deal' })).toBeDisabled();
});

test('no dialog shows without a record', () => {
  renderApp(<ConfirmDelete kind="contacts" record={null} onClose={() => {}} />);
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});
