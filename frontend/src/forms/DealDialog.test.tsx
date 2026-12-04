import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp } from '../test/render';
import { DealDialog } from './DealDialog';

test('the probability follows the stage, and a new deal starts at its column’s stage', async () => {
  renderApp(<DealDialog open onClose={() => {}} preset={{ stage: 'proposal' }} />, { '/organizations': [], '/contacts': [] });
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
