# Coding standards

How code is written in Accountable. Every change follows these, and the review checks them. When a standard and a quick fix disagree, the standard wins; when a standard doesn't suit a case, ask before breaking it.

## What good looks like

- **Simple first.** The least code that does the job and reads clearly. No speculative abstractions, options or layers "for later".
- **Surgical changes.** Touch only what the change needs. No drive-by refactors, renames or reformatting of unrelated code.
- **Readable over clever.** Clear names, small functions, early returns over deep nesting. A reader should understand a function without scrolling.
- **One source of truth.** A rule lives in one place. The backend owns the business rules; the frontend displays and sends requests.
- **Libraries over hand-rolled code.** Use popular, well-supported libraries for what they do well (tables, charts, drag and drop, forms, dates). Add a new dependency only when it clearly earns its place, and pin it in the lock file.
- **The spec describes it.** Behaviour that `docs/spec.md` doesn't describe doesn't ship. A change updates the spec in the same branch.

## Enforced checks

These run in `npm run check` and must all pass. Fix the code, never weaken a rule to make a check pass.

| Area | Tool and rule |
|---|---|
| Frontend formatting | Prettier |
| Frontend lint | ESLint with the recommended TypeScript, React Hooks and accessibility (jsx-a11y) rules |
| Backend formatting and lint | `ruff format` and `ruff check` |
| Complexity | At most 15 cyclomatic complexity per function (ESLint `complexity`, ruff `C901`) |
| Types | `tsc` for the frontend, `ty` for the backend |
| Secrets | gitleaks across the repo (the git-ignored `.env` is allowed) |
| Tests | `npm test` passes, with unit test coverage of at least 80% |

## TypeScript and React

- `strict` TypeScript. No `any`, no `@ts-ignore`, no non-null `!` to silence the compiler; narrow the type instead.
- Function components and hooks only. Follow the Rules of Hooks; no disabling `react-hooks/exhaustive-deps`.
- Server data goes through TanStack Query hooks in `src/api/`. Components don't call `fetch` directly.
- Forms use React Hook Form with a Zod schema. Validation messages say how to fix the problem.
- Pure logic (formatting, board maths, stages) lives in `src/lib/` with unit tests, away from components.
- No `console.log` left in committed code. Any browser console error fails the end-to-end tests.

## Python and the backend

- Type hints on every function, checked by `ty`.
- Pydantic models for every request and response. Validate at the edge; trust data inside.
- SQLAlchemy Core with no raw SQL strings.
- Rules are pure functions in `rules.py`; anything that writes goes in `services/`, one transaction per operation.
- Bad input never causes a 500. Errors are `{"detail": "..."}` with a plain message and the right status (404, 422).
- Money is whole cents as integers. Dates are ISO strings. "Today" comes from `clock.py`, never `date.today()` directly.

## Testing

- Every change comes with tests for the behaviour it adds or fixes. A bug fix starts with a test that fails without it.
- Test behaviour, not implementation details. Unit tests for rules and helpers, API tests for endpoints, end-to-end tests for what a user does.
- Tests are deterministic: fixed "today", fixed seed, their own database. No sleeps; wait for a condition.
- Never skip, delete or loosen a failing test to get green. Find the root cause.
- A change to how a screen looks needs a person's approval before the screenshot baselines are updated.

## Security

- No secrets, keys or personal data in code, tests, logs or commits. Keys live in the git-ignored `.env`, which agents don't read or edit.
- Validate all input on the server, whatever the frontend already checks.
- Don't log request bodies or personal data.
- Dependencies come from the official registries, pinned by the lock files.

## UI

- Follow the `brand` skill: brand tokens only (no hard-coded colors, sizes or fonts), its type scale and spacing, its tone for copy.
- Accessible by default: labels on every input, keyboard reachable actions, visible focus, at least 4.5:1 text contrast. axe-core finds no violations.
- Every list and page has loading, empty and error states.

## Git and commits

- One branch per change, named for it, with its intent and plan in `docs/changes/<branch name>/`.
- Small commits with a short message that says what changed and why, in the imperative ("Add deal search", not "Added stuff").
- No generated files, databases or build output in commits.
- Update `docs/STATUS.md` when a piece of work is finished.

## What isn't accepted

- Code that `docs/spec.md` doesn't describe, or that's missing what it does describe.
- Dead code, commented-out code or TODOs without an owner and a reason.
- Copy-pasted logic that should be shared, and shared abstractions with one caller.
- Swallowed errors (`except: pass`, empty `catch`). The one exception is a failure `docs/spec.md` says to ignore, such as local storage being unavailable for the mode, with a comment in the `catch` saying why.
- Disabling a lint, type or security rule inline without a comment saying why, agreed in review.
- Magic numbers and strings that belong in a named constant or the stage/brand definitions.
