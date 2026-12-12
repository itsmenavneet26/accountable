# Spec: Accountable

This spec describes Accountable as it stands today: what it does, the rules it follows and how it is built. It is the authority on how the product behaves. Every change updates it, so it always describes the whole product. The stack is `docs/TECH_STACK.md`. The look is the `brand` skill (`.claude/skills/brand/SKILL.md`), which this spec follows and doesn't repeat in full.

## The problem

A small business keeps track of its customers and sales in spreadsheets, inboxes and people's heads. Nobody can see at a glance which companies we deal with, who our contacts are, what's in the sales pipeline, what happened last with a customer or what needs doing next.

## The product

Accountable is a business management system: a sales CRM that will grow into a full Business OS, including ERP. Today it is a complete sales CRM for one person, running on their own computer: a private Salesforce that does the everyday CRM essentials really well, and feels sharp, modern and professional.

Its user is one salesperson at a business that sells services and software to other businesses, using Accountable on their own computer every day in place of spreadsheets. No other systems are involved.

It has five sections: the Dashboard, Organizations, Contacts, Deals and the Pipeline.

### Not in Accountable yet

Sign-in, user accounts or several users sharing the same data; a record of who did what; access from beyond the computer it runs on; following the device's own dark mode setting; a layout for phones; AI features; email, calendar or phone integrations; currencies other than US dollars; reports beyond the dashboard; tags or custom fields; changing the pipeline stages; importing or exporting data; undo on delete (the confirmation dialog is the safeguard); database migrations (if the tables have to change once real data exists, add Alembic first so it isn't lost).

## Requirements

Numbered so tests and status updates can point at them.

### General

- **R1** One command, `npm run dev`, starts the backend and the frontend together on Mac, Linux and Windows, and prints the address to open. If a port is taken, it says which one and stops. No internet connection is needed once dependencies are installed.
- **R2** The app opens on the Dashboard. A left sidebar links to Dashboard, Organizations, Contacts, Deals and Pipeline.
- **R3** Every change is saved to the database at once and is still there after a browser refresh and after a restart.
- **R4** When the database file doesn't exist, the backend creates it and fills it with the sample data.
- **R5** `npm run seed` resets the database to the sample data. If anything has changed since the last seed or empty, it first asks "This replaces your data with the sample data. Type yes to continue."; `npm run seed -- --yes` skips the question. When there's no terminal to answer in, or nothing arrives on its input within 10 seconds, it stops and says to run it with `--yes`, rather than waiting. This keeps real work from being wiped by mistake.
- **R5a** `npm run reset:empty` empties the database, after the same kind of confirmation, so real use can start from nothing. The app works with no records: every screen shows its empty state.
- **R6** `npm test` runs the backend tests, the frontend type check and unit tests, and the end-to-end tests, using a separate database, and fails if any test fails.
- **R7** Light mode and dark mode, laid out for laptop and desktop screens (1280 px wide and up). Light mode is the default.
- **R7a Dark mode toggle**: a "Dark mode" button at the foot of the sidebar, on every page, switches between the modes at once, without reloading, across every section, chart, dialog, menu, tooltip, toast and empty, loading and error state. The browser remembers the choice in local storage (key `accountable-theme`, value `light` or `dark`) and opens in it next time, with no flash of the other mode while the page loads. Anything else in that key, or local storage being unavailable, means light mode. The choice belongs to the browser, not the data, so `npm run seed` and `npm run reset:empty` leave it alone. The device's own dark mode setting is not followed.
- **R8** All money is in US dollars.
- **R9 Today** is the computer's local date. Late deals, overdue follow-ups and "this month" use it. Sample data is dated relative to the day it was seeded, so after a long gap it looks old until it's seeded again.

### Records

- **R10 Organization**: a company we do business with. Name (required), website, industry, notes. An organization has many contacts and many deals.
- **R11 Contact**: a person we deal with. First name and last name (last name required), email, phone, job title, organization (optional, for example for a freelancer), status: lead, qualified or customer (default lead). A lead is a contact with the lead status; there's no separate list of leads.
- **R12 Deal**: a potential sale. Name (required), organization (optional), main contact (optional), stage (default New), value in dollars (required, from zero up to a trillion), probability of close 0–100%, expected or actual close date (optional), and its place within its stage's column. The organization and contact are optional so a deal can be saved before they're known.
- **R13 Stage probabilities**: New 10%, Qualified 25%, Proposal 50%, Negotiation 75%, Won 100%, Lost 0%. A new deal takes its stage's probability. A deal that changes stage takes the new stage's probability, replacing any probability set by hand. A probability set by hand is kept until the stage changes.
- **R14 Activity**: something that happened, or needs to happen, with a contact or deal. Type (note, call or email), the contact or deal it's logged on, a description (required), when it happened (default now), an optional follow-up date, and whether the follow-up is done. Activities can be edited and deleted.
- **R15 Stage-change entry**: when a deal's stage changes, a timeline entry "Moved from Proposal to Negotiation" is recorded with the time, by the system. It can't be edited or deleted, so the history stays reliable, and it has no follow-up.
- **R16 Won and Lost**: when a deal moves to Won or Lost, its close date becomes today, so the revenue shows in the right month, unless a close date is entered in the same change (adding or editing the deal), which is kept. When it moves to Won, its main contact's status becomes customer. Moving back to an open stage changes neither: the user can edit the close date, and the contact may be a customer for other reasons.
- **R17 Late deal**: a deal is late when its stage isn't Won or Lost and its close date is before today.
- **R18 Contact timeline**: a contact's timeline shows activities logged on the contact, plus activities and stage-change entries logged on deals while the contact was their main contact, newest first. An activity records the deal's main contact at the moment it's logged, so history stays with the person it happened with even if the deal's contact changes later.

### Tables (Organizations, Contacts, Deals)

- **R20** Each table has a search box that filters rows as you type across the visible text columns, sortable columns (click a heading, click again to reverse), an "Add" button, and edit and delete actions on each row. Every table scrolls inside its panel on a narrow window.
- **R21** Organizations table: name, industry, website, number of contacts, number of open deals, open pipeline value.
- **R22** Contacts table: name, organization, job title, email, phone, status badge. A status filter (All, Lead, Qualified, Customer) sits beside the search box.
- **R23** Deals table: name, organization, main contact, stage badge, value, probability, close date. A late deal shows an "Overdue" badge under its close date.
- **R24** Clicking a row (or pressing Enter on it) opens the record's page.
- **R25** Add and edit open a dialog with a one-column form. Required fields are marked. Validation runs on blur and on save, and errors say how to fix them.
- **R26 Delete** asks first in a dialog that names the record and states the effect on linked records with real counts:
  - Organization: "Its 5 contacts and 3 deals are kept without an organization." Nothing linked to an organization is deleted with it.
  - Contact: "Its 4 activities are deleted. Its 2 deals are kept without a main contact." Activities logged on the contact's deals stay with the deals and stop showing on any contact timeline.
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
- **R43** The board header shows the total value and expected revenue (value times probability) of open deals (stages New to Negotiation). Each column header shows its stage, count, total value and expected revenue. All of them change the moment a card is dropped.
- **R44** Each column has an "Add deal" action that opens the deal form with that stage chosen. The new deal goes at the top of the column.
- **R45** Clicking a card opens the deal's page.
- **R46** A keyboard user can move a card between and within columns (the drag-and-drop library's keyboard support).

### Dashboard

- **R50 Key figures**, together in the dashboard's hero panel (see "Screens"): revenue won in the last 12 months (the headline, biggest on the screen) with its change on the 12 months before, open pipeline value, expected revenue of the open pipeline, deals won in the last 12 months, and the number of overdue follow-ups.
- **R51 Line chart**: revenue won per month over the last 12 months, by actual close date.
- **R52 Bar chart**: deals won and lost per month over the last 12 months.
- **R53 Pipeline funnel**: for each stage from New to Won, the total value of deals at that stage now or at a later stage (Lost excluded), in the stage colors. Each bar is never larger than the one before, so it reads as a funnel.
- **R54 Recent activity**: the 10 newest timeline entries across all records, including stage changes, each linking to its record.
- **R55 Follow-ups**: follow-ups not done, overdue ones first ("2 days overdue"), then those due in the next 14 days ("in 3 days"), each with its record and a "Mark done" action. Marking one done removes it at once.
- **R56** Every figure is calculated from the database when the dashboard loads, so a deal marked won or a new follow-up shows next time the dashboard opens, with no caching.

### Sample data

- **R60** About 12 organizations across several industries (software, logistics, healthcare, retail, finance, manufacturing and others), sold to by a business that sells services and software to other businesses.
- **R61** About 40 contacts at every status.
- **R62** 35 deals worth roughly $5k to $150k: won and lost deals spread over the past 12 months (so every month on the charts has data), four won 13 to 21 months ago (so the headline can compare with the 12 months before), open deals at every stage closing over the coming months, and 3 or 4 late.
- **R63** About 80 activities across contacts and deals, with stage-change entries matching each deal's history, some follow-ups due in the next few days, some overdue and some done.
- **R64** All dates are relative to the day the data is seeded. The data is generated from a fixed seed, so it's the same every time apart from the dates.

### Speed

- **R70** With the sample data, every list, pipeline and dashboard call answers in under 200 ms on a laptop, each page shows its content within 1 second, a table search filters within 100 ms, and a dropped card shows its new place and totals before the server replies.

### Security

- **R80** The API only answers requests whose Host is `localhost` or `127.0.0.1`, so a web page can't reach it through DNS rebinding.
- **R81** Bad input never causes a server error: missing or invalid fields give a 422 with a plain message, unknown or out-of-range ids give a 404 (or a 422 for a linked record), and `null` for a required field in an edit leaves it as it is.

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
- The database file lives in `data/` (git-ignored). `ACCOUNTABLE_DB` sets another file; tests use their own. `ACCOUNTABLE_TODAY` fixes "today", for tests. `ACCOUNTABLE_API_PORT` and `ACCOUNTABLE_WEB_PORT` set the ports (defaults 8000 and 5173).

### Repository layout

```
package.json            npm workspaces and scripts
pyproject.toml, uv.lock
scripts/run.mjs         runs the npm scripts the same way on Mac, Linux and Windows
.github/workflows/      CI: npm run check on Ubuntu (ci.yml)
.mcp.json               the Playwright MCP server, for agents checking the UI in a browser
backend/
  accountable/
    main.py             FastAPI app, routers, start-up seeding, host check, change tracking
    config.py           database path (ACCOUNTABLE_DB)
    clock.py            today and now (ACCOUNTABLE_TODAY)
    db.py               tables (SQLAlchemy Core), create and seed a new database
    rules.py            pure rules: stage probabilities, late, overdue, funnel, months
    schemas.py          Pydantic request and response models
    services/           records, stage changes and moves, deletes, timelines, dashboard
    routers/            organizations, contacts, deals, activities, pipeline, dashboard
    seed.py             sample data, and the seed and empty commands
  tests/
frontend/
  src/
    api/                typed fetch functions and TanStack Query hooks
    lib/                formatting, stages, board logic for the optimistic update, the mode (theme.ts)
    components/         layout, sidebar, table, badge, dialog, form fields, timeline, states
    forms/              organization, contact, deal and activity forms
    pages/              Dashboard, Organizations, Contacts, Deals, Pipeline, and the record pages
    styles/             brand tokens (light, and dark under [data-theme="dark"]), base, component and page styles
  index.html            applies the saved mode before the first paint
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

Styling is plain CSS files with the brand's custom properties (`frontend/src/styles/`), with no Tailwind or component kit. Fonts are bundled locally with `@fontsource` packages so the app works offline. Search, sort and paging happen in the browser, and TanStack Query holds all server data, with no global state library.

### Data model (SQLite)

| Table | Columns |
|---|---|
| `organizations` | id, name, website, industry, notes, created_at, updated_at |
| `contacts` | id, first_name, last_name, email, phone, job_title, organization_id (null), status, created_at, updated_at |
| `deals` | id, name, organization_id (null), contact_id (null), stage, value_cents, probability, close_date, position, created_at, updated_at |
| `activities` | id, kind (`note`, `call`, `email`, `stage_change`), contact_id (null), deal_id (null), description, from_stage, to_stage, occurred_at, follow_up_date, follow_up_done, created_at, updated_at |
| `meta` | key, value (records whether the data has changed since it was last seeded or emptied, so `npm run seed` knows when to ask first) |

- Money is stored as whole cents, as an integer.
- Calendar dates are ISO date strings (`2026-12-04`) and times are local ISO timestamps.
- An activity logged on a contact has `contact_id` set. An activity logged on a deal has `deal_id` set and `contact_id` set to the deal's main contact at that moment, or null if it had none.
- Deleting a contact deletes activities where `deal_id` is null and `contact_id` is the contact, and sets `contact_id` to null on the rest. Deleting a deal deletes its activities.
- `position` orders cards within a stage. Positions are whole numbers, renumbered within the column on every move.
- Foreign keys are declared, but the delete rules (unlinking and deleting linked records) are carried out in code, in one transaction, in `services/deletes.py`. That keeps to "no raw SQL" (SQLite would need a `PRAGMA` to enforce foreign keys), and the delete dialog's counts come from the same code that does the deleting.
- Indexes on the foreign keys and on `(stage, position)`.

### API

All under `/api`, JSON, with Pydantic models for every request and response. Errors are `{"detail": "..."}` with a plain message. Any successful write marks the data as changed (for R5).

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
| `GET /clock` | Today's date and the time as the app sees them, so forms default to the same "today" the rules use |
| `GET /health` | Says the backend is up |

Tables load the whole list once and search and sort in the browser. With the expected size (hundreds of records), this is instant and keeps the API simple.

### Frontend behaviour

- **Routes**: `/` (Dashboard), `/organizations`, `/organizations/:id`, `/contacts`, `/contacts/:id`, `/deals`, `/deals/:id`, `/pipeline`, and a not-found page for anything else.
- **Optimistic updates**: a pipeline move reorders the cards and recalculates the column and board totals in the browser straight away, then replaces them with the server's board. If the request fails, the board goes back and an error toast says so with "Try again". When moves overlap, the board is fetched again once they've all settled, so replies arriving out of order can't leave a card in its old place.
- **Cache refresh**: after any change, TanStack Query invalidates the lists, record pages, pipeline and dashboard that depend on it, so every screen stays in step.
- **Toasts** confirm every change in the same words as the action: "Deal added", "Deal moved to Proposal", "Contact deleted".
- **Mode**: the mode is the `data-theme` attribute on `<html>` (`light` or `dark`). A few lines of inline script in `index.html` read local storage and set it, and `index.html` links `tokens.css` and `base.css` itself, so they block the first paint, so a dark-mode user never sees a light flash. The toggle (`lib/theme.ts` and the sidebar) flips the attribute and saves it. Every color comes from the tokens, and charts and stage colors use `var(--token)`, so nothing re-renders to change mode. `color-scheme` follows the mode, so scrollbars and native date pickers match.
- **Keyboard**: Tab reaches every action, Enter opens a row, Escape closes a dialog, `/` focuses the page's search box.
- **States**: each list and page has a skeleton while loading, an empty state with an "Add" button, and an error state with "Try again". Each chart has its own empty state.

### Screens

The screens follow mockup B, Focus (`docs/mockups/b-focus/`), and the brand skill: sidebar 240 px, page header with title, description and one primary button on the right, 32 px page padding, 24 px gaps between panels and inside panels, tokens only.

- **Dashboard** (header action: "Add deal"). 12-column grid. Row 1: one hero panel across all 12 columns. Its left third has the "Revenue won" heading and description, revenue won for the last 12 months as the Big figure, the change on the 12 months before in `--primary-ink`, and below a hairline, the other four figures in a 2 by 2 grid (open pipeline, expected revenue, deals won, overdue follow-ups in `--alert-ink`). Its right two thirds hold the revenue won line chart (Sea Green line with a fading area fill, the latest full month's value labelled). Row 2: the sales funnel (7 columns), drawn as centred bars that narrow stage by stage in the stage colors, each labelled with its stage, its value and its share of the stage before ("86% of New"), and the deals won and lost bar chart (5 columns, Sea Green and Coral, legend top right, its scale one step above the busiest month). Side-by-side panels share a height. Row 3: follow-ups (6 columns) and recent activity (6 columns). Each panel has a section heading and a one-line description. Charts have no borders, horizontal `--divider` gridlines, and `$48k` and `$1.2M` on axes and tooltips.
- **Organizations, Contacts, Deals** (header action: "Add organization" / "Add contact" / "Add deal"). One panel with a toolbar (search, plus the status filter on Contacts) and the table. Row actions are ghost icon buttons with tooltips.
- **Record pages** (header action: "Log activity" on contacts and deals, "Add contact" on organizations). A details panel (4 columns) with Edit and Delete stacked, as secondary and ghost buttons, and the related tables and timeline (8 columns).
- **Pipeline** (header action: "Add deal"). Under the page header, a summary panel shows open pipeline and expected revenue in JetBrains Mono, beside a bar split by the open value in each open stage, in stage colors, with each stage's name and share lined up under its segment. Below it the board: six columns, the four open stages wider and Won and Lost narrower, scrolling sideways inside the board if the window is narrow. Each column sits on `--surface-sunken` with its stage name, a count badge in the stage color, and its total and expected values on separate lines. Open-stage cards follow the brand's pipeline card spec and add the probability beside the value and a thin probability bar in the stage color. Won and Lost cards are compact, one line with the name and the value, and can still be dragged. The drop slot is a `--divider` block, since the column is already sunken. The lifted card tilts during mouse drags only (a tilt confuses keyboard moves). Every column ends with "Add deal".
- **Dialogs**: the add and edit forms, Log activity, and delete confirmation, all 480 px wide.
- **Stage and status badges** use the brand colors in every place: tables, cards, record pages, dashboard.
- **Sidebar toggle**: at the foot of the sidebar, a ghost button with a Lucide icon (moon in light mode, sun in dark mode) and the label "Dark mode". It is a toggle button (`aria-pressed` true in dark mode), reachable with Tab and Enter or Space, with its label always visible, so it needs no tooltip. It is not a primary button, so each page keeps its one primary action.
- **Contrast**: `--info-ink` is #0B6E8F and `--alert-ink` is #C1234B, slightly darker than the brand skill's values, so text on their 18% badge tints reaches 4.5:1. The delete button's fill is `--destructive`, the same #C1234B, which stays the same in dark mode so its white text keeps 5.6:1.

### Dark mode

Dark mode follows the brand skill's dark surfaces: page background #04232E, black panels and cards, Sea Mist ink. It is the light mode's tokens with new values under `[data-theme="dark"]` in `styles/tokens.css`, and nowhere else: no component has its own dark override. Layout, type, spacing, radius, motion and copy are the same in both modes. Light mode is exactly as described above.

| Token | Light | Dark | Notes in dark |
|---|---|---|---|
| `--bg` | #F0F4F5 | #04232E | Brand dark background |
| `--surface` | #FFFFFF | #000000 | Brand black panels and cards, sidebar, pipeline cards |
| `--surface-raised` | #FFFFFF | #0A2631 | Dialogs and chart tooltips: black would vanish into the scrim, so lifted things are a step lighter instead |
| `--surface-sunken` | #E6EDEF | #10303B | Inputs, table header rows, hover rows, pipeline columns, skeletons |
| `--ink` | #073B4C | #CDD8DB | Sea Mist. 11.2:1 on `--bg`, 14.4:1 on `--surface` |
| `--ink-muted` | #4F6874 | #8FA6AE | 5.5:1 on `--surface-sunken`, the darkest place it sits |
| `--divider` | #DCE5E8 | #1C3C48 | |
| `--primary-ink` | #057A5A | #2EE0B0 | Sea Green lightened, as the brand asks |
| `--secondary-ink` | #8A5A00 | #FFC145 | Marigold itself reads on dark |
| `--tertiary-ink` | #B4472A | #F99A7C | |
| `--info-ink` | #0B6E8F | #4DB6DA | |
| `--alert-ink` | #C1234B | #FF7896 | |
| `--primary-hover` | #05C493 | #2EE0B0 | Hover lightens on dark |
| `--scrim` | rgba(7, 59, 76, 0.4) | rgba(0, 0, 0, 0.6) | |
| `--shadow-lift` | 0 8px 24px rgba(7, 59, 76, 0.12) | 0 8px 24px rgba(0, 0, 0, 0.5) | |
| `--inverse` | #073B4C | #0A2631 | Tooltips and toasts. In light mode they are Midnight with white text; `--ink` can't be their background in dark mode, where it is Sea Mist |
| `--on-inverse` | #FFFFFF | #CDD8DB | Text on `--inverse`, 11:1 in dark mode |
| `--chevron` | arrow in #4F6874 | arrow in #8FA6AE | The select arrow, an SVG data URL drawn in `--ink-muted` (a data URL can't read a variable) |

- The fills (`--primary`, `--secondary`, `--tertiary`, `--info`, `--alert`, `--destructive`), the text on them (`--on-fill` Midnight, `--white`), and the 18% tints keep their light values, so stage and status badges, buttons, chart series and the funnel keep the same colors. Badges are the tint over whatever is under them, with the dark `-ink` text.
- `--surface-raised`, `--inverse` and `--on-inverse` equal the light values used before dark mode (`--surface`, `--ink` and `--white`), so light mode doesn't change.
- **Contrast in dark mode** meets the same rule as light: 4.5:1 for body and small text. Every `-ink` token reaches at least 4.8:1 on its 18% tint over `--surface-sunken` (the hardest case) and at least 6.5:1 on `--bg`. White on `--info` and `--alert`, and Midnight on the bright fills, are unchanged and keep to the brand's 600-weight rule.
- **Charts** follow the mode through the tokens: gridlines `--divider`, axis labels `--ink-muted`, the line chart's dot and labels `--surface` and `--primary-ink`, tooltips on `--surface-raised`. The Won stage, drawn in `--primary-ink`, becomes a lighter green.

### Formatting

As in the brand skill: `$12,500` in tables and pages, `$12.5k` on cards and charts, `60%`, `12 Mar 2026` in tables, relative dates for follow-ups with the full date in a tooltip.

### Testing

`npm test` runs every suite and fails if any test fails.

- **Backend (pytest, `backend/tests/`)**: every rule in `rules.py` and `services/` (probabilities, hand-set probability kept, Won/Lost effects, late, overdue, stage-change entries, positions after moves), the delete effects and impact counts, the API's create, read, update and delete and its errors, timelines, dashboard figures against a small known dataset, the seed (record counts, every stage and status present, some late and some overdue, the confirmation, `--yes` and `--empty`), data surviving a restart, and the 200 ms target.
- **Frontend (TypeScript check and Vitest, `frontend/src/`)**: formatting helpers (money, dates, percentages), stages, the optimistic board recalculation, form validation, and the shared components.
- **End to end (Playwright with installed Chrome, `e2e/`)**: on their own ports (8100 and 5273) and database (`data/test-e2e.db`), with a fixed "today". Every record's add, search, sort, edit and delete; the contacts filter; pipeline drags between and within columns, checked after a refresh; timelines and follow-ups; dashboard figures against the API; empty data; a full salesperson's journey; the real `npm run dev`, restart, `seed` and `reset:empty` commands; the brand rules read from the rendered page, in both modes; mockup B's layout from element positions; accessibility with axe-core, in both modes; the dark mode toggle switching every screen and being remembered after a reload; speed budgets; the frontend's stages against the API; and screenshot comparison against baselines a person has approved (macOS only), for every screen, dialog, the empty dashboard and the pipeline mid-drag, in light mode and again in dark mode. Tests start in light mode with empty local storage. Any browser console error fails the test.
- **CI**: `.github/workflows/ci.yml` has one job, `check`, on Ubuntu, run on every push to any branch. It installs a pinned, checksum-verified gitleaks and scans the working tree and history first, so a leaked secret fails the run straight away, then runs `npm run check` with the runner's Google Chrome. If it fails, it uploads the Playwright HTML report (`playwright-report/`). It has read-only permissions, uses no secrets, and pins actions to commits, except `astral-sh/setup-uv`, which has no major version tags and is pinned to its full release number and installs the latest uv. It skips the screenshot comparison, since fonts render a little differently there.
