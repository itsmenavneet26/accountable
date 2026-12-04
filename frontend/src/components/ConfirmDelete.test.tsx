import { screen } from '@testing-library/react';
import { renderApp } from '../test/render';
import { ConfirmDelete, impactText } from './ConfirmDelete';

test('the impact text uses the real counts', () => {
  expect(impactText('organizations', { contacts: 5, deals: 3 })).toBe('Its 5 contacts and 3 deals are kept without an organization.');
  expect(impactText('organizations', { contacts: 1, deals: 0 })).toBe('Its 1 contact is kept without an organization.');
  expect(impactText('organizations', { contacts: 0, deals: 0 })).toBe('Nothing else is linked to it.');
  expect(impactText('contacts', { activities: 4, deals: 2 })).toBe('Its 4 activities are deleted. Its 2 deals are kept without a main contact.');
  expect(impactText('contacts', { activities: 0, deals: 1 })).toBe('Its 1 deal is kept without a main contact.');
  expect(impactText('deals', { activities: 6, stage_changes: 3 })).toBe('Its 6 activities and stage history are deleted.');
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
