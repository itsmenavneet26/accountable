The project has not yet started.

## Setup

- The brand guidelines are now the `brand` skill in `.claude/skills/brand/SKILL.md`, which replaces `docs/BRAND.md`. Besides the original fonts, colors, surfaces and tone, it sets color tokens with contrast-checked text variants, a type scale, spacing steps, the layout, component rules, UX principles and a checklist for UI work.
- The `frontend-design` plugin is installed at project scope (`.claude/settings.json`). The brand skill takes its useful rules (no all-caps labels, no `→` on buttons, quiet motion, consistent action names, plain error and empty-state copy) and says the brand wins wherever the two disagree.
- `docs/intent.md` now covers more after an interview with the user: what deleting does to linked records, the probability for each stage, what happens automatically when a deal is won or lost, which links are optional, when a deal counts as late, who the user is, how big the sample data is, timelines shared between a deal and its contact, and two new success criteria (it feels fast, and a week of real daily use).
- `docs/spec.md` sets out the requirements and the design for the MVP, following the brand skill. Its 11 concerns are decided: the user accepted every recommendation, including a confirmation on `npm run seed` and a new `npm run reset:empty`.
- Three mockups of the dashboard and pipeline are in `docs/mockups/` (A Ledger, B Focus, C Desk). The user chose B, Focus, and `docs/spec.md` records the choice and describes its layout under "Chosen mockup" and "Screens".
