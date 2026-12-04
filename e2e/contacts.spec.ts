import { expect, getJson, open, row, test, toast } from './fixtures';

test('add, find, sort, edit and delete a contact', async ({ page }) => {
  await open(page, '/contacts');
  await page.getByRole('button', { name: 'Add contact' }).click();
  const dialog = page.getByRole('dialog', { name: 'Add contact' });
  await dialog.getByLabel('First name').fill('Robin');
  await dialog.getByLabel('Email').fill('robin@');
  await dialog.getByLabel('Email').blur();
  await expect(dialog.getByText('Enter an email address like name@company.com.')).toBeVisible();
  await dialog.getByLabel('Email').fill('robin.quinn@kestrel.dev');
  await dialog.getByRole('button', { name: 'Add contact' }).click();
  await expect(dialog.getByText('Enter the last name.')).toBeVisible();
  await dialog.getByRole('textbox', { name: 'Last name' }).fill('Quinn');
  await dialog.getByLabel('Organization').selectOption({ label: 'Kestrel Software' });
  await dialog.getByLabel('Job title').fill('Head of sales');
  await dialog.getByRole('button', { name: 'Add contact' }).click();
  await toast(page, 'Contact added');

  await page.getByRole('searchbox', { name: 'Search contacts' }).fill('quinn');
  await expect(row(page, 'Robin Quinn')).toContainText('Kestrel Software');
  await expect(row(page, 'Robin Quinn')).toContainText('Lead');
  await page.getByRole('searchbox').fill('');

  const table = page.getByRole('table', { name: 'Contacts' });
  await table.getByRole('button', { name: 'Name' }).click();
  await expect(table.locator('tbody tr').first()).toContainText('Owen Adeyemi');
  await table.getByRole('button', { name: 'Name' }).click();
  await expect(table.locator('tbody tr').first()).toContainText('Omar Whitfield');

  await row(page, 'Robin Quinn').getByRole('button', { name: 'Edit Robin Quinn' }).click();
  const edit = page.getByRole('dialog', { name: 'Edit contact' });
  await edit.getByRole('combobox', { name: 'Status' }).selectOption('qualified');
  await edit.getByRole('button', { name: 'Save contact' }).click();
  await toast(page, 'Contact saved');
  await expect(row(page, 'Robin Quinn')).toContainText('Qualified');

  await row(page, 'Robin Quinn').getByRole('button', { name: 'Delete Robin Quinn' }).click();
  const confirm = page.getByRole('dialog', { name: 'Delete contact' });
  await expect(confirm).toContainText('Nothing else is linked to it.');
  await confirm.getByRole('button', { name: 'Delete contact' }).click();
  await toast(page, 'Contact deleted');
  await expect(row(page, 'Robin Quinn')).toHaveCount(0);
});

test('filter contacts by status', async ({ page, request }) => {
  const contacts = await getJson(request, '/contacts');
  const count = (status: string) => contacts.filter((c: { status: string }) => c.status === status).length;
  await open(page, '/contacts');
  const filter = page.getByRole('group', { name: 'Filter by status' });
  const rows = page.getByRole('table', { name: 'Contacts' }).locator('tbody tr');
  for (const [name, status] of [['Lead', 'lead'], ['Qualified', 'qualified'], ['Customer', 'customer']]) {
    await filter.getByRole('button', { name }).click();
    await expect(rows).toHaveCount(count(status));
    for (const text of await rows.locator('.badge').allTextContents()) expect(text).toBe(name);
  }
  await filter.getByRole('button', { name: 'All' }).click();
  await expect(rows).toHaveCount(40);
});

test('deleting a contact says what happens to its activities and deals', async ({ page, request }) => {
  const contacts = await getJson(request, '/contacts');
  const james = contacts.find((c: { name: string }) => c.name === 'James Becker');
  const impact = await getJson(request, `/contacts/${james.id}/delete-impact`);
  await open(page, `/contacts/${james.id}`);
  await page.getByRole('button', { name: 'Delete contact' }).click();
  const confirm = page.getByRole('dialog', { name: 'Delete contact' });
  expect(impact).toEqual({ activities: 0, deals: 2 });
  await expect(confirm).toContainText("Deleting James Becker can't be undone. Its 2 deals are kept without a main contact.");
  await confirm.getByRole('button', { name: 'Delete contact' }).click();
  await toast(page, 'Contact deleted');
  await expect(page).toHaveURL(/\/contacts$/);
  const deal = (await getJson(request, '/deals')).find((d: { name: string }) => d.name === 'Data platform retainer');
  expect(deal.contact_id).toBeNull();
});

test('a contact page shows its organization, deals and timeline', async ({ page }) => {
  await open(page, '/contacts');
  await row(page, 'James Becker').click();
  await expect(page.getByRole('heading', { name: 'James Becker', level: 1 })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Halcyon Health' })).toBeVisible();
  await expect(page.getByRole('table', { name: 'Deals' }).getByRole('row')).toHaveCount(3);
  await expect(page.getByRole('list', { name: 'Timeline' }).getByRole('listitem').first()).toContainText('Book the kickoff with James');
  await page.getByRole('link', { name: 'Halcyon Health' }).click();
  await expect(page.getByRole('heading', { name: 'Halcyon Health', level: 1 })).toBeVisible();
});
