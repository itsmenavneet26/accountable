import { expect, open, test } from './fixtures';

test.use({ sampleData: false });

test('with no data, every screen shows its empty state with no errors', async ({ page }) => {
  await open(page, '/');
  await expect(page.getByTestId('revenue-won')).toHaveText('$0');
  await expect(page.getByText('Revenue won each month will show here once you win your first deal.')).toBeVisible();
  await expect(page.getByText('How much value reaches each stage will show here once you add deals.')).toBeVisible();
  await expect(page.getByText('Deals won and lost each month will show here.')).toBeVisible();
  await expect(page.getByText(/Nothing to follow up/)).toBeVisible();

  await open(page, '/organizations');
  await expect(page.getByText('The companies you sell to will be listed here.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Add your first organization' })).toBeVisible();
  await open(page, '/contacts');
  await expect(page.getByRole('button', { name: 'Add your first contact' })).toBeVisible();
  await open(page, '/deals');
  await expect(page.getByRole('button', { name: 'Add your first deal' })).toBeVisible();
  await open(page, '/pipeline');
  await expect(page.getByText('No open deals yet.')).toBeVisible();
  await expect(page.getByTestId('board-total')).toHaveText('$0');
});

test('the first record can be added from an empty screen', async ({ page }) => {
  await open(page, '/organizations');
  await page.getByRole('button', { name: 'Add your first organization' }).click();
  const dialog = page.getByRole('dialog', { name: 'Add organization' });
  await dialog.getByRole('textbox', { name: 'Name', exact: true }).fill('First Customer Ltd');
  await dialog.getByRole('button', { name: 'Add organization' }).click();
  await expect(page.getByRole('row').filter({ hasText: 'First Customer Ltd' })).toBeVisible();
});
