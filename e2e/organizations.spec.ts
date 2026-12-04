import { expect, getJson, open, row, test, toast } from './fixtures';

test('add, find, sort, edit and delete an organization', async ({ page, request }) => {
  await open(page, '/organizations');
  const table = page.getByRole('table', { name: 'Organizations' });

  await page.getByRole('button', { name: 'Add organization' }).click();
  const dialog = page.getByRole('dialog', { name: 'Add organization' });
  await dialog.getByRole('button', { name: 'Add organization' }).click();
  await expect(dialog.getByText('Enter the organization’s name.')).toBeVisible();
  await dialog.getByRole('textbox', { name: 'Name', exact: true }).fill('Acme Robotics');
  await dialog.getByLabel('Industry').fill('Manufacturing');
  await dialog.getByLabel('Website').fill('acmerobotics.com');
  await dialog.getByRole('button', { name: 'Add organization' }).click();
  await toast(page, 'Organization added');
  await expect(dialog).toBeHidden();

  await page.getByRole('searchbox', { name: 'Search organizations' }).fill('robot');
  await expect(table.getByRole('row')).toHaveCount(2);
  await expect(row(page, 'Acme Robotics')).toBeVisible();
  await page.getByRole('searchbox').fill('');

  const names = () => table.locator('tbody tr td:first-child').allTextContents();
  await table.getByRole('button', { name: 'Name' }).click();
  const ascending = await names();
  expect(ascending).toEqual([...ascending].sort((a, b) => a.localeCompare(b)));
  await table.getByRole('button', { name: 'Name' }).click();
  expect(await names()).toEqual([...ascending].reverse());

  await row(page, 'Acme Robotics').getByRole('button', { name: 'Edit Acme Robotics' }).click();
  const edit = page.getByRole('dialog', { name: 'Edit organization' });
  await edit.getByRole('textbox', { name: 'Name', exact: true }).fill('Acme Robotics Group');
  await edit.getByRole('button', { name: 'Save organization' }).click();
  await toast(page, 'Organization saved');
  await expect(row(page, 'Acme Robotics Group')).toBeVisible();

  await row(page, 'Acme Robotics Group').getByRole('button', { name: 'Delete Acme Robotics Group' }).click();
  const confirm = page.getByRole('dialog', { name: 'Delete organization' });
  await expect(confirm).toContainText('Deleting Acme Robotics Group can\'t be undone. Nothing else is linked to it.');
  await confirm.getByRole('button', { name: 'Delete organization' }).click();
  await toast(page, 'Organization deleted');
  await expect(row(page, 'Acme Robotics Group')).toHaveCount(0);
  const all = await getJson(request, '/organizations');
  expect(all.find((o: { name: string }) => o.name.startsWith('Acme'))).toBeUndefined();
});

test('deleting an organization keeps its contacts and deals, with the real counts', async ({ page, request }) => {
  await open(page, '/organizations');
  await row(page, 'Northwind Logistics').getByRole('button', { name: 'Delete Northwind Logistics' }).click();
  const confirm = page.getByRole('dialog', { name: 'Delete organization' });
  await expect(confirm).toContainText('Its 3 contacts and 4 deals are kept without an organization.');
  await confirm.getByRole('button', { name: 'Delete organization' }).click();
  await toast(page, 'Organization deleted');
  const deals = await getJson(request, '/deals');
  expect(deals.filter((d: { name: string; organization_id: number | null }) => ['Fleet analytics pilot', 'Route optimization rollout'].includes(d.name)).map((d: { organization_id: number | null }) => d.organization_id)).toEqual([null, null]);
});

test('an organization page shows its contacts and deals, and opens them', async ({ page }) => {
  await open(page, '/organizations');
  await row(page, 'Northwind Logistics').click();
  await expect(page.getByRole('heading', { name: 'Northwind Logistics', level: 1 })).toBeVisible();
  await expect(page.getByRole('table', { name: 'Contacts' }).getByRole('row')).toHaveCount(4);
  const deals = page.getByRole('table', { name: 'Deals' });
  await expect(deals.getByRole('row')).toHaveCount(5);
  await deals.getByRole('row', { name: /Route optimization rollout/ }).click();
  await expect(page.getByRole('heading', { name: 'Route optimization rollout', level: 1 })).toBeVisible();
});

test('a row opens with Enter', async ({ page }) => {
  await open(page, '/organizations');
  await row(page, 'Halcyon Health').focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Halcyon Health', level: 1 })).toBeVisible();
});
