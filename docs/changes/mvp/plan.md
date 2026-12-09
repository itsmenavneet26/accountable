# Plan: building the Accountable MVP

This plan builds the MVP described in `docs/changes/mvp/intent.md` and specified in `docs/spec.md`, on the stack in `docs/TECH_STACK.md`, with the look of mockup B (`docs/mockups/b-focus/`) and the `brand` skill. Requirement numbers (R1, R42 and so on) refer to `docs/spec.md`.

Each phase ends with `npm test` passing and `docs/STATUS.md` updated. The end of each phase is a commit point for the user; the building agent leaves the commits to them. A phase doesn't start until the one before it passes.

## Files that change

Nothing exists yet apart from the docs, so every code file is new. `README.md` stays as it is.

### Repository root

| File | Purpose |
|---|---|
| `package.json` | npm workspaces (`frontend`). Scripts: `dev`, `test`, `test:backend`, `test:frontend`, `test:e2e`, `test:update-screenshots`, `seed`, `reset:empty`. Dev dependencies: `concurrently`, `@playwright/test`, `@axe-core/playwright`, `tree-kill`. `engines.node >= 24`. `dev` reads `ACCOUNTABLE_API_PORT`, `ACCOUNTABLE_WEB_PORT` and `ACCOUNTABLE_DB`, so `commands.spec.ts` can run it on test ports and a test database |
| `package-lock.json` | Locked npm dependencies |
| `pyproject.toml`, `uv.lock` | Python 3.12 project: `fastapi`, `uvicorn`, `sqlalchemy`, `pydantic`. Dev group: `pytest`, `httpx`. The package is `backend/accountable`, and pytest is set to `backend/tests` |
| `.gitignore` | Adds `data/`, `test-results/`, `playwright-report/`, `.venv/`, `__pycache__/`, `.pytest_cache/` |
| `.github/workflows/test.yml` | Runs `npm test` on Ubuntu, macOS and Windows when the branch is pushed, so the commands are proved on all three systems (R1). The runners come with Google Chrome |
| `scripts/run.mjs` | A small Node helper that the npm scripts call, so the commands work the same on Mac, Linux and Windows. It runs `uv run ...` with the right environment variables, without shell-specific syntax |

### Backend (`backend/accountable/`)

| File | Purpose |
|---|---|
| `__init__.py` | Package marker |
| `config.py` | Reads `ACCOUNTABLE_DB` (default `data/accountable.db`) and creates the folder |
| `db.py` | The SQLAlchemy Core `MetaData` and the five tables (`organizations`, `contacts`, `deals`, `activities`, `meta`), with indexes on the foreign keys and on `(stage, position)`. `get_engine()` and `init_db()`, which creates the tables and seeds a new database (R4) |
| `rules.py` | Pure functions with no database access: stage list and probabilities (R13), `is_late` (R17), follow-up state (overdue, due soon), funnel values (concern 8), month buckets for the charts |
| `schemas.py` | Pydantic models for every request and response, with validation (required fields, value of zero or more, probability 0–100, known stages and statuses) |
| `services/deals.py` | Changing a deal's stage in one transaction: new probability, stage-change entry, close date on Won or Lost, contact to customer on Won (R13, R15, R16). Moving a deal to a place in a column and renumbering the positions (R42) |
| `services/deletes.py` | The delete rules (concern 7) and the counts for the delete dialogs (R26), all done in code in one transaction |
| `services/dashboard.py` | Every dashboard figure (R50–R55), calculated when asked |
| `services/timeline.py` | The timelines for a contact (R18) and a deal (R32), newest first |
| `routers/organizations.py`, `contacts.py`, `deals.py`, `activities.py`, `pipeline.py`, `dashboard.py` | The JSON API in `docs/spec.md`, under `/api` |
| `clock.py` | `today()` and `now()`, which read `ACCOUNTABLE_TODAY` when it's set. The end-to-end tests set it so dates, late deals and charts are the same on every run, which the screenshot comparison needs |
| `main.py` | The FastAPI app: routers, a startup hook that calls `init_db()`, and middleware that marks the data as changed after any successful write (for R5's confirmation) |
| `seed.py` | The sample data (R60–R64), built from a fixed random seed with dates relative to today. A command line with `--empty` and `--yes`, and the confirmation question (R5, R5a) |

### Backend tests (`backend/tests/`)

| File | Covers |
|---|---|
| `conftest.py` | A fresh temporary database for each test and a FastAPI `TestClient`. A fixed "today" so date rules are predictable |
| `test_rules.py` | `rules.py` |
| `test_deals_service.py` | Stage changes, Won and Lost effects, moves and positions |
| `test_deletes.py` | Delete effects and impact counts |
| `test_api_crud.py` | Create, read, update and delete for each record, validation errors |
| `test_timeline.py` | Contact and deal timelines |
| `test_dashboard.py` | Dashboard figures against a small known dataset |
| `test_seed.py` | Sample data shape, the seed command's confirmation and `--yes`, `--empty` |
| `test_performance.py` | Every list, pipeline and dashboard call on the sample data under 200 ms (concern 10) |

### Frontend (`frontend/`)

| File | Purpose |
|---|---|
| `package.json`, `vite.config.ts`, `tsconfig*.json`, `index.html` | Vite + React + TypeScript. Vite proxies `/api` to the backend's port, read from `ACCOUNTABLE_API_PORT` (default 8000). Vitest is set up in `vite.config.ts` with jsdom |
| `src/main.tsx`, `src/App.tsx` | Fonts (`@fontsource` packages for Instrument Sans, Instrument Serif and JetBrains Mono, so it works offline), React Router, TanStack Query and the toast container |
| `src/styles/tokens.css`, `src/styles/base.css` | The brand tokens (colors, tints, spacing, radius, shadow, type scale), taken from `docs/mockups/shared/tokens.css`, and base element styles |
| `src/lib/format.ts` | Money (`$12,500` and `$12.5k`), percentages, dates (`12 Mar 2026`), relative follow-up dates ("in 3 days", "2 days overdue") |
| `src/lib/stages.ts` | Stage and status names, order, colors and default probabilities, in the same order as the backend |
| `src/lib/board.ts` | Pure functions to move a card on the board and recalculate the column and board totals, used for the optimistic update (R43) |
| `src/api/client.ts`, `src/api/types.ts`, `src/api/hooks.ts` | Typed fetch calls, plain error messages, and TanStack Query hooks with the cache invalidation listed in the spec |
| `src/components/` | `Layout` and `Sidebar`, `PageHeader`, `Panel`, `Button`, `Badge` (stage, status, overdue), `DataTable` (TanStack Table: search, sort, row actions, Enter opens a row), `Dialog` and `ConfirmDelete` (Radix), form fields (React Hook Form + Zod), `Timeline` and `LogActivityDialog`, `Skeleton`, `EmptyState`, `ErrorState`, `Icon` (Lucide) |
| `src/pages/Dashboard.tsx` and `src/pages/dashboard/` | The hero panel (figures and line chart), funnel, deals-closed bar chart, follow-ups and recent activity, with Recharts |
| `src/pages/Organizations.tsx`, `Contacts.tsx`, `Deals.tsx` | The three tables (R20–R23) |
| `src/pages/OrganizationPage.tsx`, `ContactPage.tsx`, `DealPage.tsx` | The record pages (R30–R33) |
| `src/pages/Pipeline.tsx` and `src/pages/pipeline/` | The summary panel with the split bar, the board, columns and cards with dnd-kit (R40–R46) |
| `src/forms/` | The organization, contact, deal and activity forms and their Zod schemas |
| `src/**/*.test.ts(x)` | Vitest unit tests next to the code they test |

### End-to-end tests (`e2e/`)

| File | Covers |
|---|---|
| `playwright.config.ts` | Installed Google Chrome (`channel: 'chrome'`), one worker, and a `webServer` entry that starts the backend and the frontend on test ports (8100 and 5273) with `ACCOUNTABLE_DB` set to `data/test-e2e.db`, which is seeded with `--yes` before the run. Your own data is never touched, and the tests can run while `npm run dev` is running |
| `fixtures.ts` | Reseeds the test database before each test file, and fails any test that logs a browser console error |
| `start.spec.ts`, `organizations.spec.ts`, `contacts.spec.ts`, `deals.spec.ts`, `pipeline.spec.ts`, `activities.spec.ts`, `dashboard.spec.ts`, `persistence.spec.ts`, `empty.spec.ts`, `screens.spec.ts` | See Proof |
| `journey.spec.ts` | One long test that works through every section and every action in the intent in order, the way a salesperson would (see Proof) |
| `brand.spec.ts` and `brand-checks.ts` | Automated brand checks on every screen, read from the rendered page (see Proof) |
| `visual.spec.ts` and `visual.spec.ts-snapshots/` | Screenshot comparison of every screen against approved baseline images, on fixed sample data and a fixed date |
| `layout.spec.ts` | The dashboard and pipeline layout of mockup B, checked from element positions |
| `speed.spec.ts` | How fast pages open and how fast a dropped card updates its totals |
| `a11y.spec.ts` | `@axe-core/playwright` on every screen: color contrast, labels, focus, roles |
| `commands.spec.ts` | Runs the real commands as a user would: `npm run dev` starts and serves the dashboard; stopping and starting it again keeps every change; `npm run seed` asks first, `--yes` resets, `reset:empty` empties |

### Docs

| File | Change |
|---|---|
| `docs/STATUS.md` | After every phase: what's done, and how to run the app and the tests |
| `docs/spec.md` | Only if building finds something the spec got wrong; the change is noted in `STATUS.md` |

## Order of work

### Phase 1: The skeleton and the test commands

1. Root `package.json` with the workspace and scripts, `pyproject.toml`, `uv sync`, `.gitignore`, `scripts/run.mjs`.
2. FastAPI app with `GET /api/health`. Vite + React app that shows the sidebar layout and calls the health endpoint.
3. One test of each kind: a pytest test of the health endpoint, a Vitest test of a component, and a Playwright test that opens the app and sees the sidebar.
4. `npm run dev` starts both servers together, and `npm test` runs pytest, then Vitest, then Playwright, stopping with a failure if any of them fails.

Done when: `npm run dev` opens a page with the sidebar on Mac, and `npm test` passes and fails correctly when a test is broken on purpose.

### Phase 2: The data and its rules (backend)

1. `db.py` tables and `init_db()`. `rules.py`.
2. `services/deals.py` (stage changes and moves), `services/deletes.py`, `services/timeline.py`.
3. `seed.py` with the sample data, the confirmation question, `--yes` and `--empty`. `npm run seed` and `npm run reset:empty`. A new database seeds itself on start (R4).
4. The pytest tests for all of the above.

Done when: the rules and seed tests pass, and `npm run seed` asks first only when something has changed.

### Phase 3: The API (backend)

1. Pydantic schemas.
2. The routers for organizations, contacts, deals (including `move` and `delete-impact`), activities, pipeline and dashboard (`services/dashboard.py`).
3. The middleware that marks the data as changed.
4. The API, dashboard and performance tests.

Done when: every endpoint in the spec works through `TestClient`, and the performance test is under 200 ms per call.

### Phase 4: The frontend foundation

1. Tokens, base styles and local fonts. `Layout`, `Sidebar` and `PageHeader`, matching mockup B.
2. `format.ts`, `stages.ts` and the API client and hooks.
3. The shared components: `Button`, `Badge`, `Panel`, `DataTable`, `Dialog`, `ConfirmDelete`, form fields, `Skeleton`, `EmptyState`, `ErrorState`, toasts.
4. Vitest tests for the formatting helpers and the shared components.

Done when: every route shows its page header in the right place, and the shared components pass their tests.

### Phase 5: Tables, forms and record pages

1. Organizations, Contacts (with the status filter) and Deals tables, with search, sorting, row actions and the `/` shortcut.
2. Add and edit dialogs with validation. Delete dialogs with the real counts from `delete-impact`.
3. Organization, contact and deal pages, the timeline, "Log activity", edit, delete and "Mark done" for activities, and changing a deal's stage from its page.
4. Loading, empty and error states on each.
5. End-to-end tests for organizations, contacts, deals and activities.

Done when: success criteria 2, 3 and 5 pass in the end-to-end tests.

### Phase 6: The pipeline

1. `board.ts` (moving and totals) with its Vitest tests.
2. The summary panel and split bar, the columns, the cards with probability bars, and the compact Won and Lost cards, as in mockup B.
3. dnd-kit: dragging between and within columns, the drop slot, the lifted card, keyboard moves, the optimistic update with rollback and a "Try again" toast on failure, and the "Deal moved to Proposal" toast.
4. "Add deal" in each column.
5. The pipeline end-to-end tests.

Done when: success criterion 4 passes, including order after a refresh.

### Phase 7: The dashboard

1. The hero panel with the five figures and the line chart, the funnel with shares, the deals-closed bar chart, follow-ups with "Mark done", and recent activity, as in mockup B.
2. Recharts styled to the brand: no borders, horizontal `--divider` gridlines, `$48k` and `$1.2M` on axes and tooltips.
3. The dashboard end-to-end tests.

Done when: success criteria 1 and 6 pass, and the figures match the API.

### Phase 8: Check it as a salesperson would

1. `journey.spec.ts`, `commands.spec.ts`, `speed.spec.ts`, `brand.spec.ts`, `layout.spec.ts` and `a11y.spec.ts`. Fix whatever they find.
2. `screens.spec.ts` saves a screenshot of every screen. Compare the dashboard and pipeline with mockup B and fix what differs. Once they match, a person approves them and `npm run test:update-screenshots` saves them as the baselines for `visual.spec.ts`. From then on, any change to how a screen looks fails the tests until it's approved again.
3. `.github/workflows/test.yml`, so `npm test` runs on Ubuntu, macOS and Windows when the branch is pushed.
4. The run-through in a real browser by a person, which the intent requires on top of the tests (criterion 10).
5. `docs/STATUS.md`: how to install, run, test, seed and empty the data, how to update the screenshot baselines, and what's left (criterion 9, a week of real use).

Done when: criteria 1 to 8 and 10 pass. The MVP is then ready for real use; it is done after criterion 9.

## Risks

| Risk | Why it matters | What we do |
|---|---|---|
| Drag and drop within and across columns | It's the most complex interaction, and dropping "anywhere in a column" across several containers is where dnd-kit setups usually go wrong. Positions can drift or the card can jump back | Keep the board logic in pure functions (`board.ts`) with unit tests. The server is the source of truth for positions: `move` takes a stage and an index and renumbers whole columns, and its reply replaces the optimistic board |
| Testing drags in Playwright | Mouse drags with dnd-kit's pointer sensor need small steps and can be flaky | Use `mouse.down`, several `mouse.move` steps and `mouse.up`, with an activation distance in the sensor. Test the keyboard moves as well, which are reliable, and check the result through the API after a refresh |
| Rules split between backend and frontend | The optimistic board recalculates totals in the browser, and could disagree with the server | Probabilities and stages live in one place on each side, with a test that the frontend's stage list matches `GET /api/pipeline`. The server's reply always wins |
| Dates and "today" | Late deals, overdue follow-ups and the month charts all depend on today. Timezones and dates stored with times can shift a day | Store calendar dates as ISO date strings (`2026-12-04`) and times as local ISO timestamps. The backend works out late and overdue. Tests fix "today" |
| SQLAlchemy Core with no raw SQL | SQLite only enforces foreign keys with a `PRAGMA`, which is raw SQL | Declare the foreign keys, but carry out the delete rules in `services/deletes.py` in one transaction, so they don't depend on the PRAGMA and the dialog counts come from the same code |
| No migrations | The schema is created fresh. A later schema change would need a reseed, which would lose real data during criterion 9's week | Accepted for the MVP. If the schema has to change after real use starts, add Alembic first. Noted in `STATUS.md` |
| `npm run seed` wiping real data | The worst mistake a user can make with this app | The confirmation question (R5), tested in `test_seed.py`. Tests never touch `data/accountable.db` |
| Commands on Windows | Environment variables, paths and `&&` work differently in Windows shells | Every npm script goes through `scripts/run.mjs` and `concurrently`. No shell syntax in `package.json`. Phase 8 checks it on Windows |
| The interactive question in `npm run seed` | Some terminals or CI don't pass input through, so the command could hang | When there's no terminal for input, the command stops with "Run npm run seed -- --yes to replace the data" instead of waiting |
| Port clashes | `npm test` while `npm run dev` is running, or another app on 8000 or 5173 | Fixed separate ports for the end-to-end tests. If a port is taken, the command says which port and stops |
| Library versions | React 19 with Recharts, dnd-kit or Radix can bring peer-dependency warnings and odd behavior | Use current stable versions known to work together, lock them, and check in phase 1 that each one installs and renders |
| Looking generic or drifting from the brand | Success criterion 7, and the brand skill's long list of things to avoid | Tokens only, components built once and reused, `brand.spec.ts` and `layout.spec.ts` on every run, and the approved screenshot baselines |
| Screenshot comparisons that fail for no real reason | Fonts render slightly differently on each operating system, and any date or random value changes the picture | Fixed sample data and `ACCOUNTABLE_TODAY`, animations off, fonts bundled locally, a small pixel tolerance. Baselines are kept per operating system, and CI compares only on the system they were made on (Linux), while the other systems run everything else |
| Speed tests that fail on a slow or busy machine | A timing test can fail because the computer was busy, not because the app is slow | Budgets with headroom (below), each measured three times and the middle value used. The 200 ms API target stays in pytest, where timing is steadier |
| Running the real `npm run dev` in a test | Starting and stopping the servers from a test can leave processes running, especially on Windows | `commands.spec.ts` starts it with its own ports and database, waits for the address, and stops the whole process tree (`tree-kill`) in `afterAll`, even when a test fails |
| The dashboard's charts look poor with little data | After `reset:empty`, the charts are empty | Each chart has a proper empty state, tested in `empty.spec.ts` |

What I decided against:

- **Server-side search, sorting and paging.** At hundreds of records, loading the list once and working in the browser is instant and simpler.
- **Tailwind or a component kit such as MUI.** The brand sets its own tokens and components. Plain CSS modules on Radix primitives keep the brand in control.
- **A global state library.** TanStack Query holds all the server data, and the little local state stays in components.
- **Undo on delete** (concern 9).

## Proof

`npm test` runs all three suites and fails if any test fails. The end-to-end tests also fail on any browser console error.

### Backend unit tests (pytest)

- **Stage rules** (`test_rules.py`): each stage's default probability; `is_late` true only for open deals with a close date before today; follow-up states (overdue, due today, due in the next 14 days, later, done); funnel values cumulative from New to Won and never larger than the stage before; month buckets cover exactly the last 12 months.
- **Deal stage changes** (`test_deals_service.py`): a new deal takes its stage's probability; a probability set by hand is kept on an edit that doesn't change the stage; a stage change replaces it; each stage change writes one "Moved from X to Y" entry; Won and Lost set the close date to today; Won makes the main contact a customer; moving out of Won changes neither the date nor the contact; a deal with no contact can be won.
- **Moves and positions** (`test_deals_service.py`): moving within a column to the top, middle and bottom; moving to another column at any index; positions in both columns are renumbered with no gaps or duplicates; a new deal goes to the top of its column.
- **Deletes** (`test_deletes.py`): deleting an organization keeps its contacts and deals without an organization; deleting a contact deletes only its own activities and keeps its deals without a contact; deleting a deal deletes its activities and stage history; every impact count matches what is then deleted or unlinked.
- **API** (`test_api_crud.py`): create, read, list, update and delete for organizations, contacts, deals and activities; required fields and invalid values return 422 with plain messages; unknown IDs return 404; stage-change entries can't be edited or deleted.
- **Timelines** (`test_timeline.py`): a contact's timeline includes its own activities and those logged on its deals while it was the main contact, newest first; an activity stays with the contact who was the main contact when it was logged, after the contact changes.
- **Dashboard** (`test_dashboard.py`): on a small known dataset, every figure is exact: revenue and deals won over 12 months, open pipeline, expected revenue, overdue count, monthly series, funnel, the 10 newest entries, and follow-ups in order. Marking a deal won and adding a follow-up change the figures straight away.
- **Seed** (`test_seed.py`): about 12 organizations, 40 contacts, 30 deals and 80 activities; every stage and status present; won deals in each of the last 12 months; 3 or 4 late deals; overdue and upcoming follow-ups; stage history matches each deal's stage; the same data twice from the fixed seed; the question is asked only after changes, `--yes` skips it, and `--empty` leaves no records.
- **Restart** (`test_api_crud.py`): changes written through the API are all there when a new app and engine open the same database file, which is what happens on a restart (criterion 2).
- **Performance** (`test_performance.py`): every list, the pipeline and the dashboard answer in under 200 ms on the sample data.

### Frontend unit tests (Vitest)

- **Formatting** (`format.test.ts`): `$12,500`, `$12.5k`, `$1.2M`, cents only when present, `60%`, `12 Mar 2026`, "in 3 days", "today", "2 days overdue".
- **Board** (`board.test.ts`): moving a card within and between columns gives the right order; column and board totals and expected revenue after a move, including into Won and Lost; a stage change applies the new default probability.
- **Stages** (`stages.test.ts`): order, colors and probabilities match the spec.
- **Forms** (`forms/*.test.ts`): required fields, value of zero or more, probability 0–100, valid email; the deal form fills in the probability when the stage changes.
- **Components**: `DataTable` searches, sorts both ways and opens a row with Enter; `ConfirmDelete` shows the record name and the impact text; `Badge` shows the right stage and status text; the timeline shows edit and delete for activities and nothing for stage changes.

### End-to-end tests (Playwright, installed Chrome)

| Spec | Proves | Success criterion |
|---|---|---|
| `start.spec.ts` | The app opens on the dashboard, and every section has sample data | 1 |
| `organizations.spec.ts`, `contacts.spec.ts`, `deals.spec.ts` | Add, search, sort both ways, edit and delete each record; the delete dialog names the record and gives the right counts; filter contacts by status; each record page shows its linked records | 2, 3 |
| `persistence.spec.ts` | Changes are still there after a browser refresh; `npm run seed -- --yes` (run against the test database) brings back the sample data | 2 |
| `pipeline.spec.ts` | Drag a card to another column: its stage and probability change, on the board and in the deals table; drag a card higher and lower in its column and drop it mid-column: it stays there after a refresh; the board and column totals change at once; "Add deal" in a column starts at that stage; late cards show "Overdue"; a keyboard move works | 4 |
| `activities.spec.ts` | Log a note, call and email on a contact and a deal; newest first; a deal's activity also shows on its contact's timeline; each stage change shows "Moved from X to Y"; edit and delete an activity; a follow-up shows on the dashboard until it's marked done | 5 |
| `dashboard.spec.ts` | The figures match the API; marking a deal won raises revenue won and deals won; a new overdue follow-up appears; the line chart, the bar chart and the funnel are there | 6 |
| `empty.spec.ts` | After `--empty`, every screen shows its empty state with no errors | R5a |
| `screens.spec.ts` | A screenshot of every screen at 1440 × 900, saved for comparing with mockup B | 7 |
| `visual.spec.ts` | Every screen matches its approved baseline image, within a small tolerance: the dashboard, pipeline (also mid-drag), the three tables, the three record pages, the add, edit, delete and log-activity dialogs, and the empty states | 7 |
| `layout.spec.ts` | Mockup B's layout from element positions: the dashboard's hero panel spans the full width with the figures on the left third and the line chart on the right; the funnel is wider than the bar chart beside it; follow-ups and recent activity share a row; the revenue figure is the largest text on the page. On the pipeline: the summary panel with the split bar is above the board; six columns, with Won and Lost narrower than the open stages | 7 |
| `brand.spec.ts` | On every screen, from the rendered page: only the three brand fonts, and JetBrains Mono for money and figures; every font size is in the type scale; every text, background and fill color is a brand token; radii are only 8, 12, 16 or 999 px; spacing between panels is 24 px and page padding 32 px; no `text-transform: uppercase`; no `→`, emoji or middle-dot separators in text; no gradients except the chart area fill; no borders on panels; exactly one primary button, in the page header; every money value has a `$` | 7 |
| `a11y.spec.ts` | No axe-core violations on any screen, including color contrast of at least 4.5:1 for body text; every interactive element can be reached with Tab and shows a visible focus ring; Escape closes dialogs and `/` focuses search | 7 |
| `speed.spec.ts` | On the sample data, each page shows its content within 1 second of navigating to it; a dropped card's column and board totals change within 100 ms of the drop, before the server replies; a deal table search filters within 100 ms of typing | 8 |
| `journey.spec.ts` | One salesperson's day from start to finish: open the dashboard; add an organization, a contact at it and a deal for them; find each by search and sort; log a call with a follow-up; see the follow-up on the dashboard; drag the deal through every stage to Won and see each "Moved from" entry, the contact become a customer and the dashboard's figures rise; mark the follow-up done; edit and delete records and check the delete dialogs. Every screen visited is checked for console errors | 1–6, 10 |
| `commands.spec.ts` | `npm run dev` starts both servers and the dashboard loads; a change made in the browser is still there after `npm run dev` is stopped and started again; `npm run seed` asks first after a change and waits for "yes"; `npm run seed -- --yes` brings back the sample data; `npm run reset:empty` leaves every screen empty | 1, 2 |
| CI (`.github/workflows/test.yml`) | All of `npm test` passes on Ubuntu, macOS and Windows | 1 |
| `fixtures.ts`, in every spec | No browser console errors on any screen | 10 |

### What still needs a person

Everything that can be automated now is. Three checks can't be, and the intent asks for a person on purpose:

- **Approving the screenshot baselines** once, against mockup B (criterion 7). A test can say a screen hasn't changed, and `brand.spec.ts` can say it follows the rules, but only a person can say it looks sharp and professional. After that, `visual.spec.ts` guards it automatically.
- **The run-through in a real browser** (criterion 10). `journey.spec.ts` does the same steps automatically, but the intent says passing tests isn't enough, so a person also uses it end to end once before it's called done.
- **A week of real use** (criterion 9), after the build.
