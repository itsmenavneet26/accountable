import { expect, getJson, open, test, toast } from './fixtures';

const money = (n: number) => '$' + n.toLocaleString('en-US', { maximumFractionDigits: 2 });

test('the figures match the API', async ({ page, request }) => {
  const api = await getJson(request, '/dashboard');
  await open(page, '/');
  await expect(page.getByTestId('revenue-won')).toHaveText(money(api.revenue_won));
  await expect(page.getByTestId('open-pipeline')).toHaveText(money(api.open_pipeline));
  await expect(page.getByTestId('expected-revenue')).toHaveText(money(api.expected_revenue));
  await expect(page.getByTestId('deals-won')).toHaveText(String(api.deals_won));
  await expect(page.getByTestId('overdue-follow-ups')).toHaveText(String(api.overdue_follow_ups));
  await expect(page.getByText('Up 36% on the 12 months before')).toBeVisible();
  await expect(page.getByRole('list', { name: 'Follow-ups' }).getByRole('listitem')).toHaveCount(api.follow_ups.length);
  await expect(page.getByRole('list', { name: 'Recent activity' }).getByRole('listitem')).toHaveCount(10);
});

test('the line chart, the bar chart and the funnel are there', async ({ page }) => {
  await open(page, '/');
  await expect(page.getByRole('img', { name: /^Revenue won per month/ }).locator('.recharts-area-curve')).toBeVisible();
  await expect(page.getByRole('img', { name: /^Deals won and lost per month/ }).locator('.recharts-bar-rectangle').first()).toBeVisible();
  const funnel = page.getByRole('list', { name: 'Sales funnel' }).getByRole('listitem');
  await expect(funnel).toHaveCount(5);
  await expect(funnel.nth(1)).toContainText('96% of New');
});

test('marking a deal won raises revenue won and deals won', async ({ page, request }) => {
  const deal = (await getJson(request, '/deals')).find((d: { name: string }) => d.name === 'Claims workflow');
  await open(page, `/deals/${deal.id}`);
  await page.getByRole('combobox', { name: 'Stage' }).selectOption('won');
  await toast(page, 'Deal moved to Won');
  await page.getByRole('navigation').getByRole('link', { name: 'Dashboard' }).click();
  await expect(page.getByTestId('revenue-won')).toHaveText('$756,000');
  await expect(page.getByTestId('deals-won')).toHaveText('13');
  await expect(page.getByRole('list', { name: 'Recent activity' }).getByRole('listitem').first()).toContainText('Moved from Proposal to Won');
});

test('a new overdue follow-up appears', async ({ page, request }) => {
  const deal = (await getJson(request, '/deals')).find((d: { name: string }) => d.name === 'LMS migration');
  await open(page, `/deals/${deal.id}`);
  await page.getByRole('button', { name: 'Log activity' }).click();
  const dialog = page.getByRole('dialog', { name: 'Log activity' });
  await dialog.getByLabel('Description').fill('Chase the signed order form');
  await dialog.getByLabel('Follow-up date').fill('2026-12-02');
  await dialog.getByRole('button', { name: 'Log activity' }).click();
  await toast(page, 'Activity logged');
  await page.getByRole('navigation').getByRole('link', { name: 'Dashboard' }).click();
  await expect(page.getByTestId('overdue-follow-ups')).toHaveText('5');
  await expect(page.getByRole('list', { name: 'Follow-ups' }).getByRole('listitem').filter({ hasText: 'Chase the signed order form' })).toContainText('2 days overdue');
});
