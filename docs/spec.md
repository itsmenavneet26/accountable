# Spec: the Accountable MVP

This spec turns `docs/intent.md` into requirements and a design. Where it fills a gap in the intent, it says so and gives the decision. The stack is `docs/TECH_STACK.md`. The look is the `brand` skill (`.claude/skills/brand/SKILL.md`), which this spec follows and doesn't repeat in full.

## Concerns

These came up while writing the spec. The user reviewed them on 4 Dec 2026 and accepted every recommended decision below, and the requirements follow them.

1. **The brand's delete-dialog example contradicts the intent.** The brand skill's example says "Deleting Acme Ltd also deletes its 3 deals". The intent says deleting an organization keeps its contacts and deals and unlinks them. The intent wins: nothing linked to an organization is deleted with it. The brand skill's example has been corrected to match.
2. **Real daily use and the sample data.** Success criterion 9 asks the salesperson to use Accountable for a week for real sales, but the database starts full of sample data and the only reset command brings the sample data back. There's no way to start empty except deleting every record by hand, and running `npm run seed` by mistake wipes real work. *Decided:* `npm run seed` asks for confirmation when the database holds changes made since the last seed (skippable with `--yes`), and a second command, `npm run reset:empty`, gives an empty database. The user approved the second command, and `docs/intent.md` now includes it.
3. **Success criterion 9 can't be checked by whoever builds it.** A week of real use happens after the build. *Decided:* the build is "ready for use" when criteria 1 to 8 and 10 pass; it's "done" after criterion 9.
4. **Moving a deal out of Won or Lost.** The intent sets the close date when a deal is won or lost, and makes its contact a customer when it's won. It doesn't say what happens when a deal moves back to an open stage. *Decided:* the close date stays as it is (the user can edit it), and the contact's status doesn't change back, because they may be a customer for other reasons.
5. **Which contact's timeline shows a deal's activity.** An activity logged on a deal also shows on its main contact's timeline. If the deal's main contact changes later, the history could follow the new contact or stay with the old one. *Decided:* an activity records the deal's main contact at the moment it's logged, so history stays with the person it happened with. Stage-change entries do the same.
6. **Stage-change entries aren't activities the user wrote.** The intent says activities can be edited and deleted. *Decided:* stage-change entries are created by the system and can't be edited or deleted, so the history stays reliable. They have no follow-up.
7. **What happens to activities when a record is deleted.** *Decided:* deleting a deal deletes the activities logged on it, including its stage-change entries. Deleting a contact deletes the activities logged directly on that contact. Activities logged on a deal stay with the deal and stop showing on any contact timeline. The delete dialog says all of this with the real counts.
8. **What "value reaching each stage" means on the funnel.** The intent doesn't define it. *Decided:* for each stage from New to Won, the funnel shows the total value of deals that are at that stage now or at a later stage (Lost excluded). Each bar is then never larger than the one before, which is what makes it read as a funnel.
9. **Undo on delete.** The brand asks for "Undo" on a deletion toast "if possible". *Decided:* left out of the MVP. The confirmation dialog is the safeguard, and undo would need soft deletes everywhere.
10. **"Feels fast" needs a number.** *Decided:* with the sample data, every API call answers in under 200 ms on a laptop, and a dragged card shows its new place and totals in the same frame it's dropped (optimistic update).
11. **"Today" is the computer's own date.** Late deals, overdue follow-ups and "this month" use the local date. Sample data is dated relative to the day it was seeded, so after a long gap the sample data looks old until it's seeded again.

## Requirements

Numbered so tests and status updates can point at them.

### General

- **R1** One command, `npm run dev`, starts the backend and the frontend together on Mac, Linux and Windows, and prints the address to open. No internet connection is needed once dependencies are installed.
- **R2** The app opens on the Dashboard. A left sidebar links to Dashboard, Organizations, Contacts, Deals and Pipeline.
- **R3** Every change is saved to the database at once and is still there after a browser refresh and after a restart.
- **R4** When the database file doesn't exist, the backend creates it and fills it with the sample data.
- **R5** `npm run seed` resets the database to the sample data. If anything has changed since the last seed, it first asks "This replaces your data with the sample data. Type yes to continue."; `npm run seed -- --yes` skips the question. When there's no terminal to answer in, it stops and says to run it with `--yes` instead of waiting (concern 2).
- **R5a** `npm run reset:empty` empties the database, after the same kind of confirmation, so real use can start from nothing. The app works with no records: every screen shows its empty state.
- **R6** `npm test` runs the frontend unit tests, the backend unit tests and the end-to-end tests, using a separate database, and fails if any test fails.
- **R7** Light mode only, laid out for laptop and desktop screens (1280 px wide and up).
- **R8** All money is in US dollars.

### Records

- **R10 Organization**: name (required), website, industry, notes.
- **R11 Contact**: first name and last name (last name required), email, phone, job title, organization (optional), status: lead, qualified or customer (default lead).
- **R12 Deal**: name (required), organization (optional), main contact (optional), stage (default New), value in dollars (required, zero or more), probability of close 0–100%, expected or actual close date (optional), and its place within its stage's column.
- **R13 Stage probabilities**: New 10%, Qualified 25%, Proposal 50%, Negotiation 75%, Won 100%, Lost 0%. A new deal takes its stage's probability. A deal that changes stage takes the new stage's probability, replacing any probability set by hand. A probability set by hand is kept until the stage changes.
- **R14 Activity**: type (note, call or email), the contact or deal it's logged on, a description (required), when it happened (default now), an optional follow-up date, and whether the follow-up is done.
- **R15 Stage-change entry**: when a deal's stage changes, a timeline entry "Moved from Proposal to Negotiation" is recorded with the time, by the system. It can't be edited or deleted (concern 6).
- **R16 Won and Lost**: when a deal moves to Won or Lost, its close date becomes today, unless a close date is entered in the same change (adding or editing the deal), which is kept. When it moves to Won, its main contact's status becomes customer. Moving back to an open stage changes neither (concern 4).
- **R17 Late deal**: a deal is late when its stage isn't Won or Lost and its close date is before today.
- **R18 Contact timeline**: a contact's timeline shows activities logged on the contact, plus activities and stage-change entries logged on deals while the contact was their main contact (concern 5), newest first.

### Tables (Organizations, Contacts, Deals)

- **R20** Each table has a search box that filters rows as you type across the visible text columns, sortable columns (click a heading, click again to reverse), an "Add" button, and edit and delete actions on each row.
- **R21** Organizations table: name, industry, website, number of contacts, number of open deals, open pipeline value.
- **R22** Contacts table: name, organization, job title, email, phone, status badge. A status filter (All, Lead, Qualified, Customer) sits beside the search box.
- **R23** Deals table: name, organization, main contact, stage badge, value, probability, close date. A late deal shows an "Overdue" badge beside its close date.
- **R24** Clicking a row (or pressing Enter on it) opens the record's page.
- **R25** Add and edit open a dialog with a one-column form. Required fields are marked. Validation runs on blur and on save, and errors say how to fix them.
- **R26 Delete** asks first in a dialog that names the record and states the effect on linked records with real counts:
  - Organization: "Its 5 contacts and 3 deals are kept without an organization."
  - Contact: "Its 4 activities are deleted. Its 2 deals are kept without a main contact."
  - Deal: "Its 6 activities and stage history are deleted."

### Record pages

- **R30 Organization page**: its details, its contacts, and its deals, each in a table that opens the record. Edit and delete actions.
- **R31 Contact page**: its details, a link to its organization, its deals, and its timeline (R18). "Log activity" is the page's main action.
- **R32 Deal page**: its details (stage badge, value, probability, expected revenue, close date, late state), links to its organization and main contact, and its timeline of activities and stage changes, newest first. "Log activity" is the page's main action. The stage can be changed here as well as on the pipeline, with the same effects.
- **R33 Timeline**: each entry shows its type icon, description, when it happened, and its follow-up (date, overdue state, done state). Activities have edit, delete and "Mark done" actions. Stage-change entries have none.

### Pipeline

- **R40** One column per stage, in order: New, Qualified, Proposal, Negotiation, Won, Lost.
- **R41** Each card shows the deal name, organization, value, close date and, if late, an "Overdue" badge and red ring.
- **R42** Dragging a card to another column changes the deal's stage (with R13, R15 and R16). Dragging within a column changes its place. A card can be dropped anywhere in a column and stays exactly where it was dropped, including after a refresh.
- **R43** The board header shows the total value and expected revenue of open deals (stages New to Negotiation). Each column header shows its stage, count, total value and expected revenue. All of them change the moment a card is dropped.
- **R44** Each column has an "Add deal" action that opens the deal form with that stage chosen. The new deal goes at the top of the column.
- **R45** Clicking a card opens the deal's page.
- **R46** A keyboard user can move a card between and within columns (the drag-and-drop library's keyboard support).

### Dashboard

- **R50 Key figures**, together in the dashboard's first panel (see "Screens"): revenue won in the last 12 months (the headline, biggest on the screen), open pipeline value, expected revenue of the open pipeline, deals won in the last 12 months, and the number of overdue follow-ups.
- **R51 Line chart**: revenue won per month over the last 12 months, by actual close date.
- **R52 Bar chart**: deals won and lost per month over the last 12 months.
- **R53 Pipeline funnel**: value reaching each stage from New to Won (concern 8), in the stage colors.
- **R54 Recent activity**: the 10 newest timeline entries across all records, including stage changes, each linking to its record.
- **R55 Follow-ups**: follow-ups not done, overdue ones first ("2 days overdue"), then those due in the next 14 days ("in 3 days"), each with its record and a "Mark done" action. Marking one done removes it at once.
- **R56** Every figure is calculated from the database when the dashboard loads, so a deal marked won or a new follow-up shows next time the dashboard opens, with no caching.

### Sample data

- **R60** About 12 organizations across several industries (software, logistics, healthcare, retail, finance, manufacturing and others), sold to by a business that sells services and software to other businesses.
- **R61** About 40 contacts at every status.
- **R62** About 30 deals worth roughly $5k to $150k: won and lost deals spread over the past 12 months (so every month on the charts has data), open deals at every stage closing over the coming months, and 3 or 4 late.
- **R63** About 80 activities across contacts and deals, with stage-change entries matching each deal's history, some follow-ups due in the next few days, some overdue and some done.
- **R64** All dates are relative to the day the data is seeded. The data is generated from a fixed seed, so it's the same every time apart from the dates.

## Design

### Architecture

```
browser ──► Vite dev server (frontend/, React + TypeScript)
                │  /api/* proxied
                ▼
            FastAPI (backend/) ──► SQLAlchemy Core ──► SQLite file (data/accountable.db)
```

- The frontend calls the backend's JSON API through Vite's proxy, so there's one address to open.
- The backend owns every rule: stage probabilities, stage-change entries, Won/Lost effects, positions, late and overdue, and dashboard figures. The frontend displays and sends requests. Its one piece of logic is the pipeline's optimistic update, which moves the card and recalculates the totals at once and is then replaced by the server's reply, so the server's rules always win.
- The database file lives in `data/` (git-ignored). Tests set `ACCOUNTABLE_DB` to their own file.

### Repository layout

`docs/plan.md` lists every file and what it's for. In outline:

```
package.json            npm workspaces and scripts
pyproject.toml, uv.lock
scripts/run.mjs         runs the npm scripts the same way on Mac, Linux and Windows
backend/
  accountable/
    main.py             FastAPI app, routers, start-up seeding
    config.py           database path (ACCOUNTABLE_DB)
    db.py               tables (SQLAlchemy Core), create and seed a new database
    rules.py            pure rules: stage probabilities, late, overdue, funnel, months
    schemas.py          Pydantic request and response models
    services/           stage changes and moves, deletes, timelines, dashboard
    routers/            organizations, contacts, deals, activities, pipeline, dashboard
    seed.py             sample data, and the seed and empty commands
  tests/
frontend/
  src/
    api/                typed fetch functions and TanStack Query hooks
    lib/                formatting, stages, board logic for the optimistic update
    components/         layout, sidebar, table, badge, dialog, form fields, timeline, states
    forms/              organization, contact, deal and activity forms
    pages/              Dashboard, Organizations, Contacts, Deals, Pipeline, and the record pages
    styles/             brand tokens and base styles
e2e/                    Playwright tests and config
data/                   the SQLite files (git-ignored)
```

### Libraries

| Need | Library |
|---|---|
| Routing | React Router |
| Server data, caching, optimistic updates | TanStack Query |
| Tables (sorting, filtering) | TanStack Table |
| Charts | Recharts |
| Drag and drop with keyboard support | dnd-kit (core + sortable) |
| Dialogs, menus, tooltips | Radix UI primitives, styled with the brand tokens |
| Forms and validation | React Hook Form + Zod |
| Icons | Lucide |
| Toasts | Sonner, styled with the brand tokens |
| Dates | date-fns |
| Running backend and frontend together | concurrently |
| Backend | FastAPI, Pydantic, SQLAlchemy Core, Uvicorn |

Styling is plain CSS with the brand's custom properties (CSS modules per component). Fonts are bundled locally with `@fontsource` packages so the app works offline.

### Data model (SQLite)

| Table | Columns |
|---|---|
| `organizations` | id, name, website, industry, notes, created_at, updated_at |
| `contacts` | id, first_name, last_name, email, phone, job_title, organization_id (null), status, created_at, updated_at |
| `deals` | id, name, organization_id (null), contact_id (null), stage, value_cents, probability, close_date, position, created_at, updated_at |
| `activities` | id, kind (`note`, `call`, `email`, `stage_change`), contact_id (null), deal_id (null), description, from_stage, to_stage, occurred_at, follow_up_date, follow_up_done, created_at, updated_at |
| `meta` | key, value (records whether the data has changed since it was last seeded or emptied, so `npm run seed` knows when to ask first; concern 2) |

- Money is stored as whole cents, as an integer.
- An activity logged on a contact has `contact_id` set. An activity logged on a deal has `deal_id` set and `contact_id` set to the deal's main contact at that moment (concern 5), or null if it had none.
- Deleting a contact deletes activities where `deal_id` is null and `contact_id` is the contact, and sets `contact_id` to null on the rest. Deleting a deal deletes its activities (concern 7).
- `position` orders cards within a stage. Positions are whole numbers, renumbered within the column on every move.
- Foreign keys are declared, but the delete rules (unlinking and deleting linked records) are carried out in code, in one transaction, in `services/deletes.py`. That keeps to "no raw SQL" (SQLite would need a `PRAGMA` to enforce foreign keys), and the delete dialog's counts come from the same code that does the deleting.

### API

All under `/api`, JSON, with Pydantic models for every request and response. Errors are `{"detail": "..."}` with a plain message.

| Method and path | Purpose |
|---|---|
| `GET/POST /organizations`, `GET/PATCH/DELETE /organizations/{id}` | List (with counts and open value), create, read (with its contacts and deals), update, delete |
| `GET /organizations/{id}/delete-impact` | Counts for the delete dialog. Contacts and deals have the same endpoint |
| `GET/POST /contacts`, `GET/PATCH/DELETE /contacts/{id}` | Same pattern. A contact's read includes its organization, deals and timeline |
| `GET/POST /deals`, `GET/PATCH/DELETE /deals/{id}` | Same pattern. A deal's read includes its organization, contact and timeline. A stage change through PATCH applies R13, R15, R16 |
| `POST /deals/{id}/move` | `{stage, index}`: puts the deal at that place in that stage, renumbers both columns, applies stage effects if the stage changed. Returns the new board |
| `GET /pipeline` | Columns with their ordered cards and totals, plus board totals |
| `POST /activities`, `PATCH/DELETE /activities/{id}` | Log, edit (including mark done) and delete. Stage-change entries refuse edit and delete |
| `GET /dashboard` | Key figures, monthly series, funnel, recent activity, follow-ups |
| `GET /clock` | Today's date and the time as the app sees them, so forms default to the same "today" the rules use (fixed by `ACCOUNTABLE_TODAY` in tests) |

Tables load the whole list once and search and sort in the browser. With the expected size (hundreds of records), this is instant and keeps the API simple.

### Frontend behaviour

- **Routes**: `/` (Dashboard), `/organizations`, `/organizations/:id`, `/contacts`, `/contacts/:id`, `/deals`, `/deals/:id`, `/pipeline`.
- **Optimistic updates**: a pipeline move reorders the cards and recalculates the column and board totals in the browser straight away, then replaces them with the server's board. If the request fails, the board goes back and an error toast says so with "Try again".
- **Cache refresh**: after any change, TanStack Query invalidates the lists, record pages, pipeline and dashboard that depend on it, so every screen stays in step.
- **Toasts** confirm every change in the same words as the action: "Deal added", "Deal moved to Proposal", "Contact deleted".
- **Keyboard**: Tab reaches every action, Enter opens a row, Escape closes a dialog, `/` focuses the page's search box.
- **States**: each list and page has a skeleton while loading, an empty state with an "Add" button, and an error state with "Try again".

### Screens

All screens follow the brand skill: sidebar 240 px, page header with title, description and one primary button on the right, 32 px page padding, 24 px gaps between panels and inside panels, tokens only.

- **Dashboard** (header action: "Add deal"), as in mockup B. 12-column grid. Row 1: one hero panel across all 12 columns. Its left third has the "Revenue won" heading and description, revenue won for the last 12 months as the Big figure, the change on the 12 months before in `--primary-ink`, and below a hairline, the other four figures in a 2 by 2 grid (open pipeline, expected revenue, deals won, overdue follow-ups in `--alert-ink`). Its right two thirds hold the revenue won line chart (Sea Green line with a fading area fill, the latest full month's value labelled). Row 2: the sales funnel (7 columns), drawn as centred bars that narrow stage by stage in the stage colors, each labelled with its stage, its value and its share of the stage before ("86% of New"), and the deals won and lost bar chart (5 columns, Sea Green and Coral, legend top right). Row 3: follow-ups (6 columns) and recent activity (6 columns). Each panel has a section heading and a one-line description.
- **Organizations, Contacts, Deals** (header action: "Add organization" / "Add contact" / "Add deal"). One panel with a toolbar (search, plus the status filter on Contacts) and the table. Row actions are ghost icon buttons with tooltips.
- **Record pages** (header action: "Log activity" on contacts and deals, "Add contact" on organizations). A details panel (4 columns) with Edit and Delete as secondary and ghost buttons, and the related tables and timeline (8 columns).
- **Pipeline** (header action: "Add deal"), as in mockup B. Under the page header, a summary panel shows open pipeline and expected revenue in JetBrains Mono, beside a bar split by the open value in each open stage, in stage colors, with each stage's name and share lined up under its segment. Below it the board: six columns, the four open stages wider and Won and Lost narrower, scrolling sideways inside the board if the window is narrow. Each column sits on `--surface-sunken` with its stage name, a count badge in the stage color, and its total and expected values on separate lines. Open-stage cards follow the brand's pipeline card spec and add the probability beside the value and a thin probability bar in the stage color. Won and Lost cards are compact, one line with the name and the value, and can still be dragged. The drop slot is a `--divider` block, since the column is already sunken. Every column ends with "Add deal".
- **Dialogs**: the add and edit forms, Log activity, and delete confirmation, all 480 px wide.
- **Stage and status badges** use the brand colors in every place: tables, cards, record pages, dashboard.

### Chosen mockup

The user chose mockup B, Focus (`docs/mockups/b-focus/`), on 4 Dec 2026, over A, Ledger and C, Desk. The build follows its dashboard and pipeline screenshots, and the Dashboard and Pipeline entries above describe it. The other screens take their look from the same mockup: the same sidebar, page header, panels, badges and type.

What B brings:

- The dashboard leads with revenue won: the headline figure and its line chart share one panel, so the most important number is the biggest thing on the screen.
- The funnel reads as a funnel, with the share that carries on to each stage.
- The pipeline shows at a glance where the open value sits, and each card shows its probability as well as its value.
- Won and Lost take less room than the open stages, which are where the work is.

### Formatting

As in the brand skill: `$12,500` in tables and pages, `$12.5k` on cards and charts, `60%`, `12 Mar 2026` in tables, relative dates for follow-ups with the full date in a tooltip.

### Testing

- **Backend (pytest)**: every rule in `rules.py` and `services/` (probabilities, hand-set probability kept, Won/Lost effects, late, overdue, stage-change entries, positions after moves), the delete effects and impact counts, timelines, dashboard figures against a small known dataset, the seed (record counts, every stage and status present, some late and some overdue, the confirmation), data surviving a restart, and the 200 ms target.
- **Frontend (Vitest)**: formatting helpers (money, dates, percentages), the optimistic board recalculation, and form validation.
- **End to end (Playwright with installed Chrome)**: one test per success criterion where it can be automated. Start the app on a fresh test database; add, search, sort, edit and delete each record type; filter contacts; drag a card between and within columns and check stage, probability, totals and order after a refresh; log an activity with a follow-up and see it on the dashboard; mark it done; mark a deal won and see the dashboard figures change; check the browser console has no errors on every screen. Also automated: a full salesperson journey through every section and action; the real `npm run dev`, restart, `seed` and `reset:empty` commands; the brand rules read from the rendered page; mockup B's layout from element positions; accessibility with axe-core; speed budgets; and screenshot comparison against baselines a person has approved. `npm test` also runs on Ubuntu, macOS and Windows in CI. `docs/plan.md` lists each test.

### Performance

The target in concern 10. SQLite with indexes on the foreign keys and on `(stage, position)` is far more than enough at this size. The dashboard is one endpoint calculated in a few queries.

## Mapping to success criteria

| Criterion in the intent | Requirements |
|---|---|
| 1 Start with one command, land on a dashboard with sample data | R1, R2, R4, R60–R64 |
| 2 Add, search, sort, edit, delete; survives refresh and restart; reset | R3, R5, R5a, R20–R26 |
| 3 Contacts filter; record pages show links | R22, R30–R32 |
| 4 Pipeline drag, order, totals, add in column, late | R13, R17, R40–R46 |
| 5 Timelines and follow-ups | R14–R18, R33, R55 |
| 6 Dashboard figures match and update | R50–R56 |
| 7 Sharp, on-brand, stunning dashboard | Screens, the brand skill's checklist |
| 8 Feels fast | Concern 10, Performance |
| 9 A week of real use | Concern 2 and 3 |
| 10 Used end to end in a real browser, no console errors | Testing, plus a manual run-through |
