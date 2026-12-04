The MVP is built (all eight phases of `docs/plan.md`) and `npm test` passes. It's ready for the run-through by a person (criterion 10) and then a week of real use (criterion 9).

## Setup

- The brand guidelines are now the `brand` skill in `.claude/skills/brand/SKILL.md`, which replaces `docs/BRAND.md`. Besides the original fonts, colors, surfaces and tone, it sets color tokens with contrast-checked text variants, a type scale, spacing steps, the layout, component rules, UX principles and a checklist for UI work.
- The `frontend-design` plugin is installed at project scope (`.claude/settings.json`). The brand skill takes its useful rules (no all-caps labels, no `→` on buttons, quiet motion, consistent action names, plain error and empty-state copy) and says the brand wins wherever the two disagree.
- `docs/intent.md` now covers more after an interview with the user: what deleting does to linked records, the probability for each stage, what happens automatically when a deal is won or lost, which links are optional, when a deal counts as late, who the user is, how big the sample data is, timelines shared between a deal and its contact, and two new success criteria (it feels fast, and a week of real daily use).
- `docs/spec.md` sets out the requirements and the design for the MVP, following the brand skill. Its 11 concerns are decided: the user accepted every recommendation, including a confirmation on `npm run seed` and a new `npm run reset:empty`.
- Three mockups of the dashboard and pipeline are in `docs/mockups/` (A Ledger, B Focus, C Desk). The user chose B, Focus, and `docs/spec.md` records the choice and describes its layout under "Chosen mockup" and "Screens".
- `docs/plan.md` sets out the build in eight phases, with the files that change, the risks and the tests that prove each success criterion. R50 in `docs/spec.md` now places the key figures in the hero panel, to match mockup B. No code yet.
- `docs/spec.md` and `docs/TECH_STACK.md` were brought in line with `docs/plan.md`: delete rules carried out in code (no `PRAGMA`), the `meta` table, the repository layout, the optimistic update, `npm run seed` with no terminal, and the `reset:empty` command.
- `docs/plan.md` now automates the checks that were done by hand: a full journey test, the real commands and a restart, brand and layout checks, accessibility, speed, approved screenshot baselines, and CI on three operating systems. Only approving the baselines, one run-through by a person and the week of real use stay manual, as the intent asks.

## The build

- All eight phases of `docs/plan.md` are done: the skeleton and commands, the data and rules, the API, the frontend foundation, the tables, forms and record pages, the pipeline, the dashboard, and the checks a salesperson would make.
- `npm test` runs 71 backend tests (pytest), 33 frontend unit tests (Vitest, after a TypeScript check), and the end-to-end tests in Chrome (Playwright). The end-to-end tests cover every record, the pipeline drags, timelines and follow-ups, the dashboard figures, empty data, the brand rules, mockup B's layout, accessibility (axe-core), speed, approved screenshots, a whole salesperson's day, and the real `npm run dev`, restart, `seed` and `reset:empty` commands.
- The screens were compared with mockup B and brought in line: the headline figure's spacing, the share figures under the pipeline's split bar, and the compact Won and Lost cards. The screenshot baselines in `e2e/visual.spec.ts-snapshots/` were made on macOS from those screens.
- `.github/workflows/test.yml` runs `npm test` on Ubuntu, macOS and Windows on every push. CI skips the screenshot comparison, since fonts render a little differently there.

## How to run it

Install once: Node 24 or later, uv, and Google Chrome. Then, in the project folder:

```
uv sync
npm install
```

- `npm run dev` starts Accountable. Open http://localhost:5173. The first start creates `data/accountable.db` with the sample data. Press Ctrl+C to stop.
- `npm run seed` puts the sample data back. If you've changed anything since the last seed, it asks you to type yes first; `npm run seed -- --yes` skips the question.
- `npm run reset:empty` empties the database, to start using Accountable for real. It asks first in the same way.
- `npm test` runs every test (see `AGENTS.md`). It needs nothing else running and never touches your data.
- `npm run test:update-screenshots` saves new screenshot baselines, after a person has approved how the screens look.

## Differences from the spec and plan

- **Two brand colors are slightly darker.** The brand's `--info-ink` (#0E7A9E) and `--alert-ink` (#C7254E) on their 18% badge tints only reach 3.9:1 and 4.4:1, below the brand's own 4.5:1 rule, which the accessibility tests caught. The app uses #0B6E8F and #C1234B. The delete button uses `--alert-ink` as its fill, because white on Raspberry is 3.6:1. The brand skill should be updated to match.
- **The sample data has 35 deals rather than about 30.** Four were won 13 to 21 months ago, so the dashboard can show "Up 36% on the 12 months before". Every other count matches the spec.
- **Styling is plain CSS files** (`frontend/src/styles/`) with the brand tokens, rather than CSS modules per component. It's the same approach the plan chose (plain CSS on Radix, no Tailwind), in fewer files.
- **The lifted card tilts only during mouse drags.** A tilted card confused dnd-kit's keyboard moves between columns.
- **Vite 8 refuses a second dev server in the same folder**, so `npm run dev` and the test servers pass `--bypass-lock`. `npm run dev` still checks its ports first and says which one is in use.

## What's left

- A person approves the screens. Look at `e2e/screens/` (made by `npx playwright test --config e2e/playwright.config.ts screens.spec.ts`) beside `docs/mockups/b-focus/`. If you want changes, ask for them, then run `npm run test:update-screenshots`.
- The run-through in a real browser by a person, the way a salesperson would (criterion 10).
- A week of real use (criterion 9): `npm run reset:empty`, then use it for your own sales.
- No migrations yet. If the database's tables have to change after real use starts, add Alembic first, so real data isn't lost.
