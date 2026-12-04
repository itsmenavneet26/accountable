// Runs the npm scripts the same way on Mac, Linux and Windows, with no shell-specific syntax in package.json.
import { spawn } from 'node:child_process';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import concurrently from 'concurrently';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [task, ...rest] = process.argv.slice(2);
const env = { ...process.env, PYTHONPATH: path.join(root, 'backend') };
const apiPort = Number(env.ACCOUNTABLE_API_PORT || 8000);
const webPort = Number(env.ACCOUNTABLE_WEB_PORT || 5173);
env.ACCOUNTABLE_API_PORT = String(apiPort);
env.ACCOUNTABLE_WEB_PORT = String(webPort);

function run(command) {
  return new Promise((resolve) => {
    const child = spawn(command, { cwd: root, env, stdio: 'inherit', shell: true });
    child.on('exit', (code) => resolve(code ?? 1));
  });
}

function portIsFree(port) {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.once('error', () => resolve(false));
    server.once('listening', () => server.close(() => resolve(true)));
    server.listen(port, '127.0.0.1');
  });
}

const tasks = {
  async dev() {
    for (const port of [apiPort, webPort]) {
      if (!(await portIsFree(port))) {
        console.error(`Port ${port} is already in use. Stop whatever is using it (perhaps Accountable is already running) and try again.`);
        return 1;
      }
    }
    console.log(`\nAccountable is starting. Open http://localhost:${webPort} in your browser. Press Ctrl+C to stop.\n`);
    const { result } = concurrently(
      [
        { name: 'api', command: `uv run uvicorn accountable.main:app --host 127.0.0.1 --port ${apiPort} --log-level warning` },
        { name: 'web', command: `npm run dev --workspace frontend -- --port ${webPort} --strictPort --bypass-lock` },
      ],
      { cwd: root, env, killOthersOn: ['failure', 'success'], prefixColors: ['cyan', 'green'] },
    );
    return result.then(() => 0, () => 1);
  },
  'test:backend': () => run('uv run pytest -q'),
  'test:frontend': () => run('npm run test --workspace frontend'),
  'test:e2e': () => run(`npx playwright test --config e2e/playwright.config.ts ${rest.join(' ')}`),
  'test:update-screenshots': () =>
    run('npx playwright test --config e2e/playwright.config.ts visual.spec.ts --update-snapshots'),
  async test() {
    for (const step of ['test:backend', 'test:frontend', 'test:e2e']) {
      console.log(`\n== npm run ${step}\n`);
      const code = await tasks[step]();
      if (code !== 0) {
        console.error(`\n${step} failed, so npm test stops here.`);
        return code;
      }
    }
    console.log('\nAll tests passed.');
    return 0;
  },
  seed: () => run(`uv run python -m accountable.seed ${rest.join(' ')}`),
  'reset:empty': () => run(`uv run python -m accountable.seed --empty ${rest.join(' ')}`),
};

if (!tasks[task]) {
  console.error(`Unknown task "${task}". Use one of: ${Object.keys(tasks).join(', ')}`);
  process.exit(1);
}
process.exit(await tasks[task]());
