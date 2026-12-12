The MVP is built (all eight phases of `docs/changes/mvp/plan.md`) and `npm test` passes. It's ready for the run-through by a person (criterion 10) and then a week of real use (criterion 9).

## Setup

- The brand guidelines are now the `brand` skill in `.claude/skills/brand/SKILL.md`, which replaces `docs/BRAND.md`. Besides the original fonts, colors, surfaces and tone, it sets color tokens with contrast-checked text variants, a type scale, spacing steps, the layout, component rules, UX principles and a checklist for UI work.
- The `frontend-design` plugin is installed at project scope (`.claude/settings.json`). The brand skill takes its useful rules (no all-caps labels, no `→` on buttons, quiet motion, consistent action names, plain error and empty-state copy) and says the brand wins wherever the two disagree.
- `docs/changes/mvp/intent.md` now covers more after an interview with the user: what deleting does to linked records, the probability for each stage, what happens automatically when a deal is won or lost, which links are optional, when a deal counts as late, who the user is, how big the sample data is, timelines shared between a deal and its contact, and two new success criteria (it feels fast, and a week of real daily use).
- `docs/spec.md` sets out the requirements and the design for the MVP, following the brand skill. Its 11 concerns are decided: the user accepted every recommendation, including a confirmation on `npm run seed` and a new `npm run reset:empty`.
- Three mockups of the dashboard and pipeline are in `docs/mockups/` (A Ledger, B Focus, C Desk). The user chose B, Focus, and `docs/spec.md` records the choice and describes its layout under "Chosen mockup" and "Screens".
- `docs/changes/mvp/plan.md` sets out the build in eight phases, with the files that change, the risks and the tests that prove each success criterion. R50 in `docs/spec.md` now places the key figures in the hero panel, to match mockup B. No code yet.
- `docs/spec.md` and `docs/TECH_STACK.md` were brought in line with `docs/changes/mvp/plan.md`: delete rules carried out in code (no `PRAGMA`), the `meta` table, the repository layout, the optimistic update, `npm run seed` with no terminal, and the `reset:empty` command.
- `docs/changes/mvp/plan.md` now automates the checks that were done by hand: a full journey test, the real commands and a restart, brand and layout checks, accessibility, speed, approved screenshot baselines, and CI on three operating systems. Only approving the baselines, one run-through by a person and the week of real use stay manual, as the intent asks.

## The build

- All eight phases of `docs/changes/mvp/plan.md` are done: the skeleton and commands, the data and rules, the API, the frontend foundation, the tables, forms and record pages, the pipeline, the dashboard, and the checks a salesperson would make.
- `npm test` runs 79 backend tests (pytest), 33 frontend unit tests (Vitest, after a TypeScript check), and the end-to-end tests in Chrome (Playwright). The end-to-end tests cover every record, the pipeline drags, timelines and follow-ups, the dashboard figures, empty data, the brand rules, mockup B's layout, accessibility (axe-core), speed, approved screenshots, a whole salesperson's day, and the real `npm run dev`, restart, `seed` and `reset:empty` commands.
- The screens were compared with mockup B and brought in line: the headline figure's spacing, the share figures under the pipeline's split bar, and the compact Won and Lost cards. The screenshot baselines in `e2e/visual.spec.ts-snapshots/` were made on macOS from those screens, and the user has approved them.
- `.github/workflows/ci.yml` has one job, `check`, on Ubuntu, run on every push to any branch. It installs a pinned, checksum-verified gitleaks and scans the working tree and history first, so a leaked secret fails the run straight away, then runs `npm run check` with the runner's Google Chrome. If it fails, it uploads the Playwright HTML report (`playwright-report/`). It has read-only permissions, uses no secrets, and pins actions to commits, except `astral-sh/setup-uv`, which has no major version tags and is pinned to its full release number and installs the latest uv. It skips the screenshot comparison, since fonts render a little differently there. It replaces `test.yml`, which ran on Ubuntu, macOS and Windows; CI no longer tests macOS and Windows.

## Review fixes

The branch was reviewed against `docs/REVIEW.md` (bugs, security, and spec and plan). Fixed:

- PATCH on a contact or organization with `null` for a required field returned a 500; the null is now ignored ("leave as it is"). Clearing a contact's organization with `null` still works.
- Deal values over a trillion, `Infinity` or `NaN` returned a 500; they're now refused with a field error, in the API and in the deal form.
- Ids too large for SQLite returned a 500; they now give the usual 404, or 422 for a linked record.
- A close date typed together with a move to Won or Lost was kept when adding a deal but replaced with today when editing one; both now keep it (R16 updated).
- Two quick pipeline drags could leave a card in its old place if the replies came back out of order. Overlapping moves now refetch the board once they've all settled.
- `npm run seed` with stdin on a pipe nobody writes to waited forever; it now gives up after 10 seconds and says to use `--yes`.
- The API refuses requests whose Host isn't `localhost` or `127.0.0.1`, which stops DNS rebinding from a web page.
- CI now has read-only permissions and pins each action to a commit. `.mcp.json` pins `@playwright/mcp` to an exact version.
- A new e2e test checks the frontend's stages and probabilities against the API, as the plan's risks table promised.
- The stray `docs/mockups/shared/Untitled` file is gone.

UI polish, within the brand and mockup B (the user approved the new screens and the baselines were updated):

- The deals table was 70px wider than its panel on a 1440px screen. A late deal's Overdue badge now sits under its close date, and every table scrolls inside its panel rather than spilling out on narrow windows.
- The Deals closed chart's scale leaves one step above the busiest month (0 to 2, not 0 to 4), with wider bars, and the dashboard's side-by-side panels share a height.
- Edit and Delete in a record's Details panel are stacked on every record page; before, they wrapped on some pages and not others.

## How to run it

Install once: Node 24 or later, uv, and Google Chrome. Then, in the project folder:

```
uv sync
npm install
```

- `npm run dev` starts Accountable. Open http://localhost:5173. The first start creates `data/accountable.db` with the sample data. Press Ctrl+C to stop.
- `npm run seed` puts the sample data back. If you've changed anything since the last seed, it asks you to type yes first; `npm run seed -- --yes` skips the question.
- `npm run reset:empty` empties the database, to start using Accountable for real. It asks first in the same way.
- `npm run check` runs every check and test (see `AGENTS.md`); it needs gitleaks installed (`brew install gitleaks`).
- `npm test` runs every test (see `AGENTS.md`). It needs nothing else running and never touches your data.
- `npm run test:update-screenshots` saves new screenshot baselines, after a person has approved how the screens look.

## Differences from the spec and plan

- **Two brand colors are slightly darker.** The brand's `--info-ink` (#0E7A9E) and `--alert-ink` (#C7254E) on their 18% badge tints only reach 3.9:1 and 4.4:1, below the brand's own 4.5:1 rule, which the accessibility tests caught. The app uses #0B6E8F and #C1234B. The delete button uses `--alert-ink` as its fill, because white on Raspberry is 3.6:1. The brand skill should be updated to match.
- **The sample data has 35 deals rather than about 30.** Four were won 13 to 21 months ago, so the dashboard can show "Up 36% on the 12 months before". Every other count matches the spec.
- **Styling is plain CSS files** (`frontend/src/styles/`) with the brand tokens, rather than CSS modules per component. It's the same approach the plan chose (plain CSS on Radix, no Tailwind), in fewer files.
- **The lifted card tilts only during mouse drags.** A tilted card confused dnd-kit's keyboard moves between columns.
- **Screenshots are compared only where baselines exist.** Baselines are macOS only, so the comparison is skipped on Linux and Windows, and in CI, rather than in CI only on Linux as the plan said.
- **`GET /api/clock`** was added so forms default to the app's "today". The spec's API table now lists it.
- **`.mcp.json`** registers the Playwright MCP server, for agents checking the UI in a browser. The plan didn't list it.
- **Vite 8 refuses a second dev server in the same folder**, so `npm run dev` and the test servers pass `--bypass-lock`. `npm run dev` still checks its ports first and says which one is in use.

## What's left

- The run-through in a real browser by a person, the way a salesperson would (criterion 10).
- A week of real use (criterion 9): `npm run reset:empty`, then use it for your own sales.
- No migrations yet. If the database's tables have to change after real use starts, add Alembic first, so real data isn't lost.

## Docs reorganized for future changes

- `docs/spec.md` now describes the whole product as it stands today and is the authority on how it behaves. It brings in the problem statement and what's out of scope from the MVP intent, folds the 11 decided concerns into the requirements, and takes in the differences listed above (the darker contrast colors, 35 sample deals, plain CSS files, the `/api/clock` and `/api/health` endpoints, the host check, input limits, the 10-second seed wait, the mouse-only card tilt). Requirement numbers are unchanged; R9 (today), R70 (speed) and R80–R81 (security) are new.
- The MVP's intent and plan moved to `docs/changes/mvp/`. Each future change gets its own `docs/changes/<branch name>/` with an `intent.md` and a `plan.md`.
- `AGENTS.md` says to read `docs/spec.md` first and only the current change's folder. `docs/REVIEW.md` has a new pass that flags code `docs/spec.md` doesn't describe.
- No code changed.

## Harness: npm run check

- `npm run check` runs Prettier and ESLint (recommended TypeScript, React Hooks and jsx-a11y rules, complexity 15) for the frontend, `ruff format`, `ruff check` (with C901 at 15) and `ty` for the backend, gitleaks across the working tree and history (`.gitleaks.toml` allows the git-ignored `.env`), then `npm test`. `npm run check:quick` skips the end-to-end tests; `npm run format` fixes the formatting.
- `npm test` now fails under 80% unit coverage: the backend is at 99% and the frontend at 99.6% statements and 96.7% branches, after 162 new Vitest tests for the API hooks, components, forms and every page.
- The frontend moved to TypeScript 6.0, because ESLint's TypeScript support doesn't work with 7 yet.
- What the checks found was fixed without weakening a rule: `any` types, functions over the complexity limit, `autoFocus` replaced by a focus hook, a ref read during render in the pipeline, non-null `!`s, and the backend's lint and type errors. A Contact or Deal form opened before its organization or contact list had loaded showed a blank dropdown instead of the preset choice; `useKeepSelection` re-applies the value once the options arrive, with tests. `.gitattributes` keeps LF line endings so the format checks agree on Windows. Two inline disables remain, each with its reason: the React Compiler warning on TanStack Table's `useReactTable`, and TanStack's `ColumnMeta` augmentation.

## Harness: hooks

- A lefthook pre-commit hook (`lefthook.yml`, installed by the root `prepare` script) formats the staged files, then runs lint, types and gitleaks on them, in about 4 seconds. No tests.
- A Claude Code `Stop` hook runs `npm run check:quick` at the end of each turn and sends any failure back to fix, once (it allows the stop when `stop_hook_active` is set).
- A Claude Code `PreToolUse` hook blocks any edit to a `.env` file, from the edit tools or the shell.

## Dark mode

Built to `docs/changes/dark-mode/plan.md`, all five phases. The user approved the dark screens and the 14 dark baselines are in `e2e/visual.spec.ts-snapshots/`.

- `styles/tokens.css` has the dark values under `[data-theme="dark"]`, and three new tokens, `--surface-raised`, `--inverse` and `--on-inverse`, that equal today's values in light mode. The 14 light baselines passed unchanged before the toggle was added.
- An inline script in `index.html` applies the saved mode before the first paint. `lib/theme.ts` reads, applies and toggles it, and the sidebar has the "Dark mode" toggle at its foot.
- Found while checking dark mode, and not in the plan: the delete button's fill was `--alert-ink`, which turns pink in dark mode and fails contrast with white text. It now uses a new `--destructive` fill (#C1234B in both modes). The spec records it.
- Found too: `e2e/visual.spec.ts` was supposed to skip a screen with no approved baseline, but with Playwright 1.65 a plain run wrote an unapproved one instead (the default `updateSnapshots` is now `"default"`, not `"missing"`). Now only `npm run test:update-screenshots` makes baselines.
- Tests: `lib/theme.test.ts` and the toggle tests in `Layout.test.tsx`; `e2e/theme.spec.ts` for the toggle, reload, every page, no flash, a bad stored value, keyboard, charts, dialogs and messages, and seed; the brand checks and axe in both modes; and every screenshot comparison again in dark mode (skipped until the dark baselines are approved).
- The dashboard and pipeline in both modes are in `docs/changes/dark-mode/`.

Review fixes (against `docs/REVIEW.md`):

- Dark mode could flash white on load: under `npm run dev`, Vite loads styles through the app's code, so the first frame had no styles. `index.html` now links `tokens.css` and `base.css`, which block the first paint, and the no-flash test checks this with the app's code blocked and nothing added by the test.
- The select arrow was a data URL with the light muted color hard-coded, so it stayed dark gray in dark mode. It is now the `--chevron` token, with a dark value.
- The brand check accepted white and Midnight anywhere in dark mode; they are now allowed only as text on fills.
- The theme test now covers `reset:empty` as well as `seed`.
- `docs/STANDARDS.md` allows an empty `catch` only where the spec says to ignore a failure (local storage for the mode), with a comment, as the user agreed.
- Not done: refreshing the light baselines for the toggle. Rewriting them showed differences beyond the sidebar foot (stacked Edit and Delete on the contact page, table columns), which came in on `main` after the baselines were approved and pass within the 1% tolerance. The approved light baselines are kept until the user approves new ones.


Harness improved (`docs/IMPROVE.md`):

- Twice on this change a color stayed the same in dark mode: the delete button's fill used `--alert-ink`, and the select arrow had a gray written into a data URL. `frontend/src/styles/colors.test.ts` now fails if a style file other than `tokens.css` writes a color itself, including as `%23` in a data URL. `docs/REVIEW.md` has a new pass, "Both modes", for fills that use text tokens.
- `docs/IMPROVE.md` has a new step: note one-off mistakes under "Seen once" below, so a repeat can be recognised.

## Seen once

- Three frontend unit tests (Contacts, Deals and Dashboard dialogs and loading) timed out at Vitest's 5 seconds once while the machine was busy, then passed on a rerun.
