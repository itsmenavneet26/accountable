import { expect, getJson, open, row, test, toast } from './fixtures';

test('add, find, sort, edit and delete a deal', async ({ page, request }) => {
  await open(page, '/deals');
  await page.getByRole('button', { name: 'Add deal' }).click();
  const dialog = page.getByRole('dialog', { name: 'Add deal' });
  await dialog.getByRole('textbox', { name: 'Name', exact: true }).fill('Analytics rollout');
  await dialog.getByLabel('Organization').selectOption({ label: 'Kestrel Software' });
  await dialog.getByRole('combobox', { name: 'Stage' }).selectOption('proposal');
  await expect(dialog.getByLabel(/Probability of close/)).toHaveValue('50');
  await dialog.getByLabel(/Value in dollars/).fill('42000');
  await dialog.getByLabel('Close date').fill('2027-01-15');
  await dialog.getByRole('button', { name: 'Add deal' }).click();
  await toast(page, 'Deal added');

  await page.getByRole('searchbox', { name: 'Search deals' }).fill('analytics roll');
  const added = row(page, 'Analytics rollout');
  await expect(added).toContainText('Kestrel Software');
  await expect(added).toContainText('Proposal');
  await expect(added).toContainText('$42,000');
  await expect(added).toContainText('50%');
  await expect(added).toContainText('15 Jan 2027');
  await page.getByRole('searchbox').fill('');

  const table = page.getByRole('table', { name: 'Deals' });
  const values = async () => (await table.locator('tbody tr td:nth-child(5)').allTextContents()).map((v) => Number(v.replace(/[$,]/g, '')));
  await table.getByRole('button', { name: 'Value' }).click();
  const first = await values();
  await table.getByRole('button', { name: 'Value' }).click();
  const second = await values();
  expect(second).toEqual([...first].reverse());
  expect(Math.max(...first)).toBe(first[0] > first.at(-1)! ? first[0] : first.at(-1));

  await added.getByRole('button', { name: 'Edit Analytics rollout' }).click();
  const edit = page.getByRole('dialog', { name: 'Edit deal' });
  await edit.getByLabel(/Probability of close/).fill('65');
  await edit.getByRole('button', { name: 'Save deal' }).click();
  await toast(page, 'Deal saved');
  await expect(added).toContainText('65%');

  await added.getByRole('button', { name: 'Delete Analytics rollout' }).click();
  const confirm = page.getByRole('dialog', { name: 'Delete deal' });
  await expect(confirm).toContainText('Nothing else is linked to it.');
  await confirm.getByRole('button', { name: 'Delete deal' }).click();
  await toast(page, 'Deal deleted');
  await expect(added).toHaveCount(0);
  expect((await getJson(request, '/deals')).some((d: { name: string }) => d.name === 'Analytics rollout')).toBe(false);
});

test('late deals show Overdue beside their close date', async ({ page }) => {
  await open(page, '/deals');
  for (const name of ['Loyalty app audit', 'Ordering portal', 'Support retainer 2027']) {
    await expect(row(page, name).locator('.b-late')).toHaveText('Overdue');
  }
  await expect(row(page, 'Claims workflow').locator('.b-late')).toHaveCount(0);
});

test('deleting a deal says its activities and stage history go too', async ({ page, request }) => {
  const deal = (await getJson(request, '/deals')).find((d: { name: string }) => d.name === 'Claims workflow');
  const impact = await getJson(request, `/deals/${deal.id}/delete-impact`);
  await open(page, `/deals/${deal.id}`);
  await page.getByRole('button', { name: 'Delete deal' }).click();
  const confirm = page.getByRole('dialog', { name: 'Delete deal' });
  await expect(confirm).toContainText(`Its ${impact.activities} activit${impact.activities === 1 ? 'y' : 'ies'} and stage history are deleted.`);
  await confirm.getByRole('button', { name: 'Delete deal' }).click();
  await expect(page).toHaveURL(/\/deals$/);
  await toast(page, 'Deal deleted');
});

test('a deal page shows its details and links, and changes stage', async ({ page }) => {
  await open(page, '/deals');
  await row(page, 'Claims workflow').click();
  await expect(page.getByRole('heading', { name: 'Claims workflow', level: 1 })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Meridian Insurance' })).toBeVisible();
  await expect(page.getByText('$24,000')).toBeVisible(); // expected revenue: $48,000 at 50%
  await page.getByRole('combobox', { name: 'Stage' }).selectOption('negotiation');
  await toast(page, 'Deal moved to Negotiation');
  await expect(page.getByText('75%')).toBeVisible();
  await expect(page.getByRole('list', { name: 'Timeline' }).getByRole('listitem').first()).toContainText('Moved from Proposal to Negotiation');
});
