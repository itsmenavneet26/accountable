// PreToolUse hook: block any change to a .env file (.env, .env.local and the like; .env.example is allowed).
// Covers the file-editing tools, and shell commands that name a .env file, since the shell can write files too.
import { readFileSync } from 'node:fs';
import path from 'node:path';

const input = JSON.parse(readFileSync(0, 'utf8') || '{}');
const tool = input.tool_name;
const args = input.tool_input ?? {};

const isEnvFile = (file) => /^\.env(\..+)?$/.test(path.basename(file)) && path.basename(file) !== '.env.example';
// A .env file named as a word in a shell command: ".env", "./.env", "app/.env.local", not ".env.example" or ".envrc".
const namesEnvFile = (command) =>
  [...command.matchAll(/(?:^|[\s'"=<>|;&(])((?:[\w.~-]*\/)*\.env(?:\.[\w-]+)?)(?=$|[\s'"<>|;&)])/g)].some(([, file]) =>
    isEnvFile(file),
  );

const file = args.file_path ?? args.notebook_path ?? args.path;
const blocked = tool === 'Bash' ? namesEnvFile(String(args.command ?? '')) : Boolean(file) && isEnvFile(String(file));

if (blocked) {
  console.error(
    '.env files are off limits: they hold the real keys, and agents never read or change them (docs/STANDARDS.md). Ask the user to make the change.',
  );
  process.exit(2);
}
