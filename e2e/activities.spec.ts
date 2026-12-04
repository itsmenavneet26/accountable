import { expect, getJson, open, test, toast } from './fixtures';

const timeline = (page: import('@playwright/test').Page) => page.getByRole('list', { name: 'Timeline' }).getByRole('listitem');

test('log a note, call and email on a contact, newest first, then edit and delete', async ({ page, request }) => {
  const contact = (await getJson(request, '/contacts')).find((c: { name: string }) => c.name === 'Tara Hughes');
  await open(page, `/contacts/${contact.id}`);
  for (const [kind, text, when] of [['Note', 'Prefers email to calls', '2026-12-04T09:00'], ['Call', 'Talked about the spring project', '2026-12-04T10:00'], ['Email', 'Sent our rate card', '2026-12-04T11:00']]) {
    await page.getByRole('button', { name: 'Log activity' }).click();
    const dialog = page.getByRole('dialog', { name: 'Log activity' });
    await dialog.getByText(kind, { exact: true }).click();
    await dialog.getByLabel('Description').fill(text);
    await dialog.getByLabel('When').fill(when);
    await dialog.getByRole('button', { name: 'Log activity' }).click();
    await toast(page, 'Activity logged');
    await expect(dialog).toBeHidden();
  }
  await expect(timeline(page).nth(0)).toContainText('Sent our rate card');
  await expect(timeline(page).nth(0).getByLabel('Email')).toBeVisible();
  await expect(timeline(page).nth(1)).toContainText('Talked about the spring project');
  await expect(timeline(page).nth(2)).toContainText('Prefers email to calls');

  await timeline(page).nth(1).getByRole('button', { name: 'Edit activity' }).click();
  const edit = page.getByRole('dialog', { name: 'Edit activity' });
  await edit.getByLabel('Description').fill('Talked about the spring project. Budget approved');
  await edit.getByRole('button', { name: 'Save activity' }).click();
  await toast(page, 'Activity saved');
  await expect(timeline(page).nth(1)).toContainText('Budget approved');

  await timeline(page).nth(2).getByRole('button', { name: 'Delete activity' }).click();
  await page.getByRole('dialog', { name: 'Delete activity' }).getByRole('button', { name: 'Delete activity' }).click();
  await toast(page, 'Activity deleted');
  await expect(page.getByText('Prefers email to calls')).toHaveCount(0);
});

test('an activity on a deal also shows on its main contact, and stage changes are recorded', async ({ page, request }) => {
  const deal = (await getJson(request, '/deals')).find((d: { name: string }) => d.name === 'Claims workflow');
  await open(page, `/deals/${deal.id}`);
  await expect(timeline(page).first()).toContainText('Moved from Qualified to Proposal');
  await expect(timeline(page).first().getByRole('button')).toHaveCount(0);

  await page.getByRole('button', { name: 'Log activity' }).click();
  const dialog = page.getByRole('dialog', { name: 'Log activity' });
  await dialog.getByText('Call', { exact: true }).click();
  await dialog.getByLabel('Description').fill('Walked through the claims demo');
  await dialog.getByRole('button', { name: 'Log activity' }).click();
  await toast(page, 'Activity logged');
  await expect(timeline(page).first()).toContainText('Walked through the claims demo');

  await page.getByRole('combobox', { name: 'Stage' }).selectOption('negotiation');
  await expect(timeline(page).first()).toContainText('Moved from Proposal to Negotiation');

  await page.getByRole('link', { name: deal.contact_name }).click();
  await expect(timeline(page).first()).toContainText('Moved from Proposal to Negotiation');
  await expect(timeline(page).nth(1)).toContainText('Walked through the claims demo');
  await expect(timeline(page).nth(1).getByRole('link', { name: 'Claims workflow' })).toBeVisible();
});

test('a follow-up shows on the dashboard until it is marked done', async ({ page, request }) => {
  const contact = (await getJson(request, '/contacts')).find((c: { name: string }) => c.name === 'Tara Hughes');
  await open(page, `/contacts/${contact.id}`);
  await page.getByRole('button', { name: 'Log activity' }).click();
  const dialog = page.getByRole('dialog', { name: 'Log activity' });
  await dialog.getByLabel('Description').fill('Send Tara the case study');
  await dialog.getByLabel('Follow-up date').fill('2026-12-07');
  await dialog.getByRole('button', { name: 'Log activity' }).click();
  await toast(page, 'Activity logged');
  await expect(timeline(page).first()).toContainText('Follow-up in 3 days');

  await page.getByRole('navigation').getByRole('link', { name: 'Dashboard' }).click();
  const followUps = page.getByRole('list', { name: 'Follow-ups' });
  const item = followUps.getByRole('listitem').filter({ hasText: 'Send Tara the case study' });
  await expect(item).toContainText('In 3 days');
  await item.getByRole('button', { name: /Mark done/ }).click();
  await toast(page, 'Follow-up marked done');
  await expect(item).toHaveCount(0);

  await open(page, `/contacts/${contact.id}`);
  await expect(timeline(page).first()).toContainText('Follow-up done');
});
