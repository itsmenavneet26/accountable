import { expect, getJson, open, row, seed, test, toast } from './fixtures';

test('changes are still there after a refresh, and seeding brings the sample data back', async ({ page, request }) => {
  await open(page, '/organizations');
  await page.getByRole('button', { name: 'Add organization' }).click();
  const dialog = page.getByRole('dialog', { name: 'Add organization' });
  await dialog.getByRole('textbox', { name: 'Name', exact: true }).fill('Persistent Partners');
  await dialog.getByRole('button', { name: 'Add organization' }).click();
  await toast(page, 'Organization added');
  await page.reload();
  await expect(row(page, 'Persistent Partners')).toBeVisible();

  seed();
  await page.reload();
  await expect(page.getByRole('table', { name: 'Organizations' }).getByRole('row')).toHaveCount(13);
  await expect(row(page, 'Persistent Partners')).toHaveCount(0);
  expect((await getJson(request, '/organizations')).length).toBe(12);
});
