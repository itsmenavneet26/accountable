# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

- `docs/spec.md`: read this first. It describes the whole product as it stands today, and it is the authority on how the product behaves
- `docs/STANDARDS.md`: how code is written here. Follow it in every change
- `docs/TECH_STACK.md`: the stack
- `docs/STATUS.md`: what's done so far
- `docs/changes/<branch name>/`: one folder per change, named after its git branch, holding that change's `intent.md` (what the change is for) and `plan.md` (how it gets built)

Read only the current change's folder, the one named after the branch you're on. The other folders are past changes: they're history, and `docs/spec.md` already describes what they did. When a change is finished, update `docs/spec.md` so it describes the product with the change in it.

Update `docs/STATUS.md` when you finish a piece of work

At Deploy, after the review fixes and before the merge, follow `docs/IMPROVE.md` to improve the harness

## Checks

Run `npm run check` before calling any change done, and fix what it finds until it passes. It stops at the first failure:

1. Prettier and ESLint (recommended TypeScript, React Hooks and jsx-a11y rules) for the frontend
2. `ruff format` and `ruff check` for the backend
3. A maximum cyclomatic complexity of 15 per function (ESLint `complexity`, ruff `C901`)
4. `ty` for the backend (`tsc` runs in `npm run test:frontend`)
5. gitleaks across the working tree and the git history (the git-ignored `.env` is allowed)
6. `npm test`, with at least 80% unit test coverage for the backend and the frontend

`npm run check:quick` runs the same checks without the end-to-end tests, for a fast loop while working. `npm run format` fixes the formatting. Never weaken a rule to make a check pass; if a rule doesn't suit a case, ask the user first. gitleaks is a separate install (`brew install gitleaks`).

## Hooks

- **Git pre-commit** (lefthook, `lefthook.yml`, installed by `npm install`): formats the staged files with Prettier and `ruff format` and stages the result, then runs ESLint, `ruff check`, `tsc`, `ty` and gitleaks on the staged changes. It skips the tests to stay quick.
- **When you finish a turn** (`.claude/hooks/check-on-stop.mjs`): runs `npm run check:quick` and, if it fails, sends the failure back to you to fix. It blocks only once, then lets you stop, so it can't loop.
- **Before any edit** (`.claude/hooks/protect-env.mjs`): blocks writing to `.env` files, through the edit tools or a shell command that names one. `.env.example` is allowed.

## Testing

`npm test` runs every test and stops with a failure if any fails:

1. `npm run test:backend`: the pytest unit and API tests in `backend/tests/`
2. `npm run test:frontend`: the TypeScript check and the Vitest unit tests in `frontend/src/`
3. `npm run test:e2e`: the Playwright end-to-end tests in `e2e/`, in the installed Google Chrome. They start the app themselves on ports 8100 and 5273 with their own database (`data/test-e2e.db`), so nothing else needs to be running and your own data is never touched

Fix failures until `npm test` passes. If a change to how a screen looks is intended, have the user approve the new screens, then run `npm run test:update-screenshots`.
