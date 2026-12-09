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

## Testing

Run `npm test` before calling any change done. It runs every test and stops with a failure if any fails:

1. `npm run test:backend`: the pytest unit and API tests in `backend/tests/`
2. `npm run test:frontend`: the TypeScript check and the Vitest unit tests in `frontend/src/`
3. `npm run test:e2e`: the Playwright end-to-end tests in `e2e/`, in the installed Google Chrome. They start the app themselves on ports 8100 and 5273 with their own database (`data/test-e2e.db`), so nothing else needs to be running and your own data is never touched

Fix failures until `npm test` passes. If a change to how a screen looks is intended, have the user approve the new screens, then run `npm run test:update-screenshots`.
