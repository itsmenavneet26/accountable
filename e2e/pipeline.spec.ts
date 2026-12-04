import type { Page } from '@playwright/test';
import { centre, drag, expect, getJson, open, row, test, toast } from './fixtures';

// Tall enough that the longest open column fits, so every card can be grabbed.
test.use({ viewport: { width: 1440, height: 1200 } });

const column = (page: Page, name: string) => page.getByRole('region', { name: `${name} column` });
const card = (page: Page, name: string) => page.locator('[data-deal-id]').filter({ hasText: name });
const order = (page: Page, name: string) => column(page, name).locator('[data-deal-id] > :first-child').allTextContents();

test('dragging a card to another column changes its stage and probability', async ({ page }) => {
  await open(page, '/pipeline');
  await expect(column(page, 'New').getByTestId('column-total')).toHaveText('$68.5k');
  await expect(page.getByTestId('board-expected')).toHaveText('$340,975');

  const target = await column(page, 'Qualified').locator('[data-deal-id]').nth(1).boundingBox();
  await drag(page, centre(await card(page, 'Fleet analytics pilot').boundingBox()), centre(target));

  await expect(column(page, 'Qualified').getByText('Fleet analytics pilot')).toBeVisible();
  await expect(card(page, 'Fleet analytics pilot')).toContainText('25%');
  await expect(column(page, 'New').getByTestId('column-total')).toHaveText('$50.5k');
  await expect(column(page, 'Qualified').getByTestId('column-total')).toHaveText('$240.5k');
  await expect(page.getByTestId('board-expected')).toHaveText('$343,675');
  await toast(page, 'Deal moved to Qualified');

  await open(page, '/deals');
  await expect(row(page, 'Fleet analytics pilot')).toContainText('Qualified');
  await expect(row(page, 'Fleet analytics pilot')).toContainText('25%');
});

test('a card dropped higher or lower in its own column stays there after a refresh', async ({ page }) => {
  await open(page, '/pipeline');
  expect(await order(page, 'Qualified')).toEqual(['Risk dashboard build', 'MES integration', 'Ordering portal', 'Solar asset tracker']);

  // The bottom card into the middle.
  await drag(page, centre(await card(page, 'Solar asset tracker').boundingBox()), centre(await card(page, 'MES integration').boundingBox()));
  await expect.poll(() => order(page, 'Qualified')).toEqual(['Risk dashboard build', 'Solar asset tracker', 'MES integration', 'Ordering portal']);
  // The top card lower down.
  await page.waitForTimeout(300);
  await drag(page, centre(await card(page, 'Risk dashboard build').boundingBox()), centre(await card(page, 'MES integration').boundingBox()));
  await expect.poll(() => order(page, 'Qualified')).toEqual(['Solar asset tracker', 'MES integration', 'Risk dashboard build', 'Ordering portal']);

  await page.waitForLoadState('networkidle');
  await page.reload();
  await expect.poll(() => order(page, 'Qualified')).toEqual(['Solar asset tracker', 'MES integration', 'Risk dashboard build', 'Ordering portal']);
});

test('a keyboard user can move a card', async ({ page, request }) => {
  await open(page, '/pipeline');
  await card(page, 'Design system').focus();
  // A person pauses between keys; dnd-kit starts listening for the arrows just after Space.
  for (const key of ['Space', 'ArrowRight', 'Space']) {
    await page.keyboard.press(key);
    await page.waitForTimeout(150);
  }
  await expect(column(page, 'Negotiation').getByText('Design system')).toBeVisible();
  await toast(page, 'Deal moved to Negotiation');
  const deal = (await getJson(request, '/deals')).find((d: { name: string }) => d.name === 'Design system');
  expect(deal).toMatchObject({ stage: 'negotiation', probability: 75 });
});

test('Enter on a card opens the deal', async ({ page }) => {
  await open(page, '/pipeline');
  await card(page, 'Claims workflow').focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Claims workflow', level: 1 })).toBeVisible();
});

test('a deal added in a column starts at that stage, at the top', async ({ page }) => {
  await open(page, '/pipeline');
  await page.getByRole('button', { name: 'Add deal to Proposal' }).click();
  const dialog = page.getByRole('dialog', { name: 'Add deal' });
  await expect(dialog.getByRole('combobox', { name: 'Stage' })).toHaveValue('proposal');
  await dialog.getByRole('textbox', { name: 'Name', exact: true }).fill('Warehouse robotics study');
  await dialog.getByLabel(/Value in dollars/).fill('15000');
  await dialog.getByRole('button', { name: 'Add deal' }).click();
  await toast(page, 'Deal added');
  await expect.poll(async () => (await order(page, 'Proposal'))[0]).toBe('Warehouse robotics study');
  await expect(column(page, 'Proposal').getByTestId('column-total')).toHaveText('$205k');
});

test('late cards stand out', async ({ page }) => {
  await open(page, '/pipeline');
  for (const name of ['Loyalty app audit', 'Ordering portal', 'Support retainer 2027']) {
    await expect(card(page, name)).toHaveClass(/late/);
    await expect(card(page, name).getByText('Overdue')).toBeVisible();
  }
  await expect(card(page, 'Claims workflow')).not.toHaveClass(/late/);
});

test('clicking a card opens the deal', async ({ page }) => {
  await open(page, '/pipeline');
  await card(page, 'LMS migration').click();
  await expect(page.getByRole('heading', { name: 'LMS migration', level: 1 })).toBeVisible();
});
