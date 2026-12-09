// Stop hook: when Claude finishes a turn, run `npm run check:quick`. If it fails, block the stop and send
// the failure back to Claude to fix. It blocks only once: when Claude is already continuing because of
// this hook (stop_hook_active), it lets Claude stop, so it can never loop.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const input = JSON.parse(readFileSync(0, 'utf8') || '{}');
if (input.stop_hook_active) process.exit(0);

const result = spawnSync('npm run check:quick', {
  cwd: input.cwd || process.cwd(),
  shell: true,
  encoding: 'utf8',
  maxBuffer: 64 * 1024 * 1024,
});
if (result.status === 0) process.exit(0);

// Keep the end of the output, where the failing step and its errors are.
const output = `${result.stdout ?? ''}${result.stderr ?? ''}`.replace(/\x1b\[[0-9;]*m/g, '');
const tail = output.split('\n').slice(-150).join('\n');
console.log(
  JSON.stringify({
    decision: 'block',
    reason: `npm run check:quick failed. Fix the cause (never weaken a rule), then finish.\n\n${tail}`,
  }),
);
