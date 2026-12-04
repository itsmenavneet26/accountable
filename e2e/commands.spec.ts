// Runs the real commands as a user would, on ports and a database of their own.
import { spawn, type ChildProcess } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import kill from 'tree-kill';
import { expect, test } from '@playwright/test';
import { ROOT, TODAY } from './settings';

const API_PORT = 8200;
const WEB_PORT = 5473;
const DB = path.join(ROOT, 'data', 'test-commands.db');
const env = { ...process.env, ACCOUNTABLE_DB: DB, ACCOUNTABLE_TODAY: TODAY, ACCOUNTABLE_API_PORT: String(API_PORT), ACCOUNTABLE_WEB_PORT: String(WEB_PORT) };
const URL = `http://localhost:${WEB_PORT}`;

test.describe.configure({ mode: 'serial', timeout: 120_000 });

let dev: ChildProcess | undefined;

function npm(args: string[]) {
  return spawn('npm', args, { cwd: ROOT, env, shell: process.platform === 'win32', stdio: ['pipe', 'pipe', 'pipe'] });
}

async function startDev() {
  dev = npm(['run', 'dev']);
  let output = '';
  dev.stdout!.on('data', (d) => (output += d));
  dev.stderr!.on('data', (d) => (output += d));
  await expect.poll(async () => {
    try {
      return (await fetch(`${URL}/api/health`)).ok;
    } catch {
      return false;
    }
  }, { timeout: 60_000, message: 'npm run dev serves the app' }).toBe(true);
  expect(output).toContain(`Open http://localhost:${WEB_PORT}`);
}

async function stopDev() {
  if (!dev?.pid) return;
  const pid = dev.pid;
  dev = undefined;
  await new Promise<void>((resolve) => kill(pid, 'SIGTERM', () => resolve()));
  await expect.poll(async () => {
    try {
      await fetch(`${URL}/api/health`);
      return 'running';
    } catch {
      return 'stopped';
    }
  }, { timeout: 20_000 }).toBe('stopped');
}

/** Runs a command, answering its question if it asks one, and returns its exit code and output. */
function run(args: string[], answer?: string): Promise<{ code: number; output: string }> {
  return new Promise((resolve) => {
    const child = npm(args);
    let output = '';
    const onData = (d: Buffer) => {
      output += d;
      if (answer !== undefined && output.includes('Type yes to continue')) {
        child.stdin!.write(`${answer}\n`);
        answer = undefined;
      }
    };
    child.stdout!.on('data', onData);
    child.stderr!.on('data', onData);
    if (answer === undefined) child.stdin!.end();
    child.on('exit', (code) => resolve({ code: code ?? 1, output }));
  });
}

test.beforeAll(() => {
  for (const suffix of ['', '-journal', '-wal', '-shm']) fs.rmSync(DB + suffix, { force: true });
});
test.afterAll(stopDev);

test('npm run dev starts both servers on a new database with the sample data', async ({ page }) => {
  await startDev();
  await page.goto(URL);
  await expect(page.getByRole('heading', { name: 'Dashboard', level: 1 })).toBeVisible();
  await expect(page.getByTestId('revenue-won')).toHaveText('$708,000');
});

test('a change made in the browser is still there after a restart', async ({ page }) => {
  await page.goto(`${URL}/organizations`);
  await page.getByRole('button', { name: 'Add organization' }).click();
  await page.getByRole('dialog').getByRole('textbox', { name: 'Name', exact: true }).fill('Restart Proof Ltd');
  await page.getByRole('dialog').getByRole('button', { name: 'Add organization' }).click();
  await expect(page.getByRole('row').filter({ hasText: 'Restart Proof Ltd' })).toBeVisible();

  await stopDev();
  await startDev();
  await page.goto(`${URL}/organizations`);
  await expect(page.getByRole('row').filter({ hasText: 'Restart Proof Ltd' })).toBeVisible();
});

test('npm run seed asks first after a change, and waits for yes', async () => {
  await stopDev();
  const refused = await run(['run', 'seed'], 'no');
  expect(refused.output).toContain('This replaces your data with the sample data. Type yes to continue.');
  expect(refused.code).not.toBe(0);
  const noAnswer = await run(['run', 'seed']);
  expect(noAnswer.output).toContain('npm run seed -- --yes');
  expect(noAnswer.code).not.toBe(0);
  const accepted = await run(['run', 'seed'], 'yes');
  expect(accepted.output).toContain('The sample data is back: 12 organizations, 40 contacts');
  expect(accepted.code).toBe(0);
});

test('npm run seed -- --yes brings back the sample data without asking', async ({ page }) => {
  await startDev();
  await page.goto(`${URL}/organizations`);
  await page.getByRole('button', { name: 'Add organization' }).click();
  await page.getByRole('dialog').getByRole('textbox', { name: 'Name', exact: true }).fill('Temporary Ltd');
  await page.getByRole('dialog').getByRole('button', { name: 'Add organization' }).click();
  await expect(page.getByRole('row').filter({ hasText: 'Temporary Ltd' })).toBeVisible();

  const result = await run(['run', 'seed', '--', '--yes']);
  expect(result.code).toBe(0);
  expect(result.output).not.toContain('Type yes');
  await page.reload();
  await expect(page.getByRole('table', { name: 'Organizations' }).getByRole('row')).toHaveCount(13);
});

test('npm run reset:empty leaves every screen empty', async ({ page }) => {
  const result = await run(['run', 'reset:empty', '--', '--yes']);
  expect(result.code).toBe(0);
  expect(result.output).toContain('The database is empty.');
  await page.goto(URL);
  await expect(page.getByTestId('revenue-won')).toHaveText('$0');
  for (const [path, line] of [['/organizations', 'The companies you sell to'], ['/contacts', 'Your leads'], ['/deals', 'Your potential sales']]) {
    await page.goto(`${URL}${path}`);
    await expect(page.getByText(line)).toBeVisible();
  }
});
