// One salesperson's day, from start to finish, through every section and action in the intent.
import type { Page } from '@playwright/test';
import { centre, drag, expect, open, test, toast } from './fixtures';

test.use({ viewport: { width: 1440, height: 1200 } });
test.setTimeout(180_000);

const nav = (page: Page, name: string) => page.getByRole('navigation').getByRole('link', { name, exact: true }).click();
const dialog = (page: Page, name: string) => page.getByRole('dialog', { name });
const timeline = (page: Page) => page.getByRole('list', { name: 'Timeline' }).getByRole('listitem');

test('a day of selling with Accountable', async ({ page }) => {
  // Open the dashboard and note the figures.
  await open(page, '/');
  await expect(page.getByTestId('revenue-won')).toHaveText('$708,000');
  await expect(page.getByTestId('deals-won')).toHaveText('12');

  // A new company, a person there, and a deal with them.
  await nav(page, 'Organizations');
  await page.getByRole('button', { name: 'Add organization' }).click();
  await dialog(page, 'Add organization').getByRole('textbox', { name: 'Name', exact: true }).fill('Bluefin Shipping');
  await dialog(page, 'Add organization').getByLabel('Industry').fill('Logistics');
  await dialog(page, 'Add organization').getByRole('button', { name: 'Add organization' }).click();
  await toast(page, 'Organization added');

  await page.getByRole('searchbox', { name: 'Search organizations' }).fill('bluefin');
  await page.getByRole('row').filter({ hasText: 'Bluefin Shipping' }).click();
  await expect(page.getByRole('heading', { name: 'Bluefin Shipping', level: 1 })).toBeVisible();
  await page.locator('.page-header').getByRole('button', { name: 'Add contact' }).click();
  const contactForm = dialog(page, 'Add contact');
  await expect(contactForm.getByLabel('Organization')).toHaveValue(/\d+/);
  await contactForm.getByLabel('First name').fill('Ines');
  await contactForm.getByRole('textbox', { name: 'Last name' }).fill('Varga');
  await contactForm.getByLabel('Job title').fill('Head of operations');
  await contactForm.getByLabel('Email').fill('ines.varga@bluefin.example');
  await contactForm.getByRole('button', { name: 'Add contact' }).click();
  await toast(page, 'Contact added');
  await expect(page.getByRole('table', { name: 'Contacts' })).toContainText('Ines Varga');

  await nav(page, 'Deals');
  await page.getByRole('button', { name: 'Add deal' }).click();
  const dealForm = dialog(page, 'Add deal');
  await dealForm.getByRole('textbox', { name: 'Name', exact: true }).fill('Bluefin tracking platform');
  await dealForm.getByLabel('Organization').selectOption({ label: 'Bluefin Shipping' });
  await dealForm.getByLabel('Main contact').selectOption({ label: 'Ines Varga, Bluefin Shipping' });
  await dealForm.getByLabel(/Value in dollars/).fill('60000');
  await dealForm.getByLabel('Close date').fill('2027-06-30');
  await dealForm.getByRole('button', { name: 'Add deal' }).click();
  await toast(page, 'Deal added');

  // Find it by search and sort.
  await page.getByRole('searchbox', { name: 'Search deals' }).fill('bluefin');
  await expect(page.getByRole('table', { name: 'Deals' }).locator('tbody tr')).toHaveCount(1);
  await page.getByRole('searchbox').fill('');
  await page.getByRole('table', { name: 'Deals' }).getByRole('button', { name: 'Close date' }).click();
  await page.getByRole('table', { name: 'Deals' }).getByRole('button', { name: 'Close date' }).click();
  await expect(page.getByRole('table', { name: 'Deals' }).locator('tbody tr').first()).toContainText('Bluefin tracking platform');

  // Log a call with a follow-up, from the contact's page.
  await nav(page, 'Contacts');
  await page.getByRole('searchbox', { name: 'Search contacts' }).fill('varga');
  await page.getByRole('row').filter({ hasText: 'Ines Varga' }).click();
  await page.getByRole('button', { name: 'Log activity' }).click();
  const log = dialog(page, 'Log activity');
  await log.getByText('Call', { exact: true }).click();
  await log.getByLabel('Description').fill('Intro call with Ines. They track 40 ships by spreadsheet');
  await log.getByLabel('Follow-up date').fill('2026-12-08');
  await log.getByRole('button', { name: 'Log activity' }).click();
  await toast(page, 'Activity logged');
  await expect(timeline(page).first()).toContainText('Follow-up in 4 days');

  // See the follow-up on the dashboard.
  await nav(page, 'Dashboard');
  const followUp = page.getByRole('list', { name: 'Follow-ups' }).getByRole('listitem').filter({ hasText: 'Intro call with Ines' });
  await expect(followUp).toContainText('In 4 days');

  // Drag the deal through every stage to Won.
  await nav(page, 'Pipeline');
  const card = () => page.locator('[data-deal-id]').filter({ hasText: 'Bluefin tracking platform' });
  for (const stage of ['Qualified', 'Proposal', 'Negotiation', 'Won']) {
    await expect(page.locator('.card.lifted')).toHaveCount(0);
    const target = page.getByRole('region', { name: `${stage} column` }).locator('.column-cards');
    const t = await target.boundingBox();
    await drag(page, centre(await card().boundingBox()), { x: t!.x + t!.width / 2, y: t!.y + 20 });
    await toast(page, `Deal moved to ${stage}`);
    await expect(page.getByRole('region', { name: `${stage} column` })).toContainText('Bluefin tracking platform');
    await page.waitForLoadState('networkidle');
  }
  await card().click();
  for (const [from, to] of [['Negotiation', 'Won'], ['Proposal', 'Negotiation'], ['Qualified', 'Proposal'], ['New', 'Qualified']]) {
    await expect(page.getByRole('list', { name: 'Timeline' })).toContainText(`Moved from ${from} to ${to}`);
  }
  await expect(page.getByText('100%')).toBeVisible();
  await page.getByRole('link', { name: 'Ines Varga' }).click();
  await expect(page.locator('.details')).toContainText('Customer');

  // The dashboard's figures rise.
  await nav(page, 'Dashboard');
  await expect(page.getByTestId('revenue-won')).toHaveText('$768,000');
  await expect(page.getByTestId('deals-won')).toHaveText('13');
  await expect(page.getByRole('list', { name: 'Recent activity' }).getByRole('listitem').first()).toContainText('Moved from Negotiation to Won');

  // Mark the follow-up done.
  await followUp.getByRole('button', { name: /Mark done/ }).click();
  await toast(page, 'Follow-up marked done');
  await expect(followUp).toHaveCount(0);

  // Edit and delete, checking what each delete dialog says.
  await nav(page, 'Contacts');
  await page.getByRole('searchbox', { name: 'Search contacts' }).fill('varga');
  await page.getByRole('button', { name: 'Edit Ines Varga' }).click();
  await dialog(page, 'Edit contact').getByLabel('Phone').fill('+1 (555) 010-2020');
  await dialog(page, 'Edit contact').getByRole('button', { name: 'Save contact' }).click();
  await toast(page, 'Contact saved');
  await expect(page.getByRole('row').filter({ hasText: 'Ines Varga' })).toContainText('+1 (555) 010-2020');

  await page.getByRole('button', { name: 'Delete Ines Varga' }).click();
  await expect(dialog(page, 'Delete contact')).toContainText('Its 1 activity is deleted. Its 1 deal is kept without a main contact.');
  await dialog(page, 'Delete contact').getByRole('button', { name: 'Delete contact' }).click();
  await toast(page, 'Contact deleted');

  await nav(page, 'Deals');
  await page.getByRole('searchbox', { name: 'Search deals' }).fill('bluefin');
  await page.getByRole('button', { name: 'Delete Bluefin tracking platform' }).click();
  await expect(dialog(page, 'Delete deal')).toContainText('Its stage history is deleted.');
  await dialog(page, 'Delete deal').getByRole('button', { name: 'Delete deal' }).click();
  await toast(page, 'Deal deleted');

  await nav(page, 'Organizations');
  await page.getByRole('searchbox', { name: 'Search organizations' }).fill('bluefin');
  await page.getByRole('button', { name: 'Delete Bluefin Shipping' }).click();
  await expect(dialog(page, 'Delete organization')).toContainText('Nothing else is linked to it.');
  await dialog(page, 'Delete organization').getByRole('button', { name: 'Delete organization' }).click();
  await toast(page, 'Organization deleted');
  await expect(page.getByText('Nothing matches your search.')).toBeVisible();

  // Every screen once more, by eye for a person and for console errors here.
  for (const section of ['Dashboard', 'Organizations', 'Contacts', 'Deals', 'Pipeline']) {
    await nav(page, section);
    await expect(page.getByRole('heading', { name: section, level: 1 })).toBeVisible();
  }
});
