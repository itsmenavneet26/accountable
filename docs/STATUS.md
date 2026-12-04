The project has not yet started.

## Setup

- The brand guidelines are now the `brand` skill in `.claude/skills/brand/SKILL.md`, which replaces `docs/BRAND.md`. Besides the original fonts, colors, surfaces and tone, it sets color tokens with contrast-checked text variants, a type scale, spacing steps, the layout, component rules, UX principles and a checklist for UI work.
- The `frontend-design` plugin is installed at project scope (`.claude/settings.json`). The brand skill takes its useful rules (no all-caps labels, no `→` on buttons, quiet motion, consistent action names, plain error and empty-state copy) and says the brand wins wherever the two disagree.
- `docs/intent.md` now covers more after an interview with the user: what deleting does to linked records, the probability for each stage, what happens automatically when a deal is won or lost, which links are optional, when a deal counts as late, who the user is, how big the sample data is, timelines shared between a deal and its contact, and two new success criteria (it feels fast, and a week of real daily use).
- `docs/spec.md` sets out the requirements and the design for the MVP, following the brand skill. Its 11 concerns are decided: the user accepted every recommendation, including a confirmation on `npm run seed` and a new `npm run reset:empty`.
- Three mockups of the dashboard and pipeline are in `docs/mockups/` (A Ledger, B Focus, C Desk). The user chose B, Focus, and `docs/spec.md` records the choice and describes its layout under "Chosen mockup" and "Screens".
- `docs/plan.md` sets out the build in eight phases, with the files that change, the risks and the tests that prove each success criterion. R50 in `docs/spec.md` now places the key figures in the hero panel, to match mockup B. No code yet.
- `docs/spec.md` and `docs/TECH_STACK.md` were brought in line with `docs/plan.md`: delete rules carried out in code (no `PRAGMA`), the `meta` table, the repository layout, the optimistic update, `npm run seed` with no terminal, and the `reset:empty` command.
- `docs/plan.md` now automates the checks that were done by hand: a full journey test, the real commands and a restart, brand and layout checks, accessibility, speed, approved screenshot baselines, and CI on three operating systems. Only approving the baselines, one run-through by a person and the week of real use stay manual, as the intent asks.
