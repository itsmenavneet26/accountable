# Plan: dark mode

How the change in `intent.md` gets built, to the design in `docs/spec.md` (R7, R7a, "Mode" under Frontend behaviour, "Sidebar toggle" and "Dark mode" under Screens). No new dependencies: the mode is a CSS attribute, a few lines of script and the existing tokens, so nothing needs a library.

## Files that change

### Frontend

| File | Change |
|---|---|
| `frontend/index.html` | An inline script in `<head>` reads `localStorage['accountable-theme']` inside a `try`, and sets `data-theme="dark"` or `"light"` on `<html>` before the stylesheet paints. Anything but `dark`, or storage that throws, gives `light`. |
| `frontend/src/lib/theme.ts` (new) | `readTheme()`, `applyTheme(mode)` (sets the attribute and saves it, ignoring a storage error) and `useTheme()` (current mode and `toggle`). The one place that knows the key and the attribute. |
| `frontend/src/lib/theme.test.ts` (new) | Unit tests, see Proof. |
| `frontend/src/components/Layout.tsx` | The sidebar gets the toggle at its foot: a ghost button, Lucide `Moon` in light mode and `Sun` in dark, label "Dark mode", `aria-pressed`. |
| `frontend/src/components/Layout.test.tsx` | Toggle tests, see Proof. |
| `frontend/src/styles/tokens.css` | New tokens `--surface-raised`, `--inverse` and `--on-inverse`, which equal the current values in light mode. A `[data-theme='dark']` block with every dark value from the spec's table, and `color-scheme: light` / `dark`. The only file with dark colors. |
| `frontend/src/styles/base.css` | The sidebar foot layout for the toggle (the sidebar becomes a column with the toggle pushed to the bottom). No colors. |
| `frontend/src/styles/components.css` | `.dialog` moves from `--surface` to `--surface-raised`. `.tooltip` and `.toast` move from `--ink` / `--white` to `--inverse` / `--on-inverse` (see Risks). No other changes. |
| `frontend/src/styles/pages.css` | `.chart-tooltip` moves from `--surface` to `--surface-raised`. |
| `frontend/src/test/setup.ts` | Clears `localStorage` and the `data-theme` attribute before each test. |

`lib/stages.ts`, `pages/dashboard/charts.tsx` and `Dashboard.tsx` already use `var(--token)` everywhere, so they don't change. Any raw color found while checking dark screens is a bug to fix by using a token, not by adding a dark override.

### End-to-end tests

| File | Change |
|---|---|
| `e2e/theme.spec.ts` (new) | The toggle, its persistence and no flash, see Proof. |
| `e2e/fixtures.ts` | A `theme` option (default `light`) that, when `dark`, puts `accountable-theme=dark` in local storage with `addInitScript` before the page loads. |
| `e2e/brand-checks.ts` | `TOKENS` becomes `TOKENS.light` and `TOKENS.dark`, and `audit(page)` takes the mode so "only brand token colors" checks against the right set. Adds `--surface-raised`, `--inverse` and `--on-inverse`. |
| `e2e/brand.spec.ts` | Every screen and dialog runs in both modes. |
| `e2e/a11y.spec.ts` | The axe screen and dialog scans run in both modes. |
| `e2e/visual.spec.ts` | Every comparison runs again in dark mode, named `<name>-dark`. Light names are unchanged so the approved baselines still apply. |
| `e2e/visual.spec.ts-snapshots/*-dark-darwin.png` (new) | 14 dark baselines, made only after the user approves the screens. |

### Docs

| File | Change |
|---|---|
| `docs/spec.md` | Add `--inverse` and `--on-inverse` to the Dark mode token table, and change "tooltips, toasts on `--surface-raised`" to say they use the inverse pair (see Risks). Add `lib/theme.ts` to the repository layout. |
| `docs/changes/dark-mode/*.png` (new) | `dashboard-light.png`, `dashboard-dark.png`, `pipeline-light.png`, `pipeline-dark.png` at 1440 × 900. |
| `docs/STATUS.md` | A "Dark mode" section once it's done. |

## Order of work

Each phase ends with `npm run check:quick` passing. The last one ends with `npm run check`.

### Phase 1: tokens and the mode switch, without UI

1. Add `--surface-raised`, `--inverse` and `--on-inverse` to `tokens.css` with their light values. Move `.dialog`, `.chart-tooltip`, `.tooltip` and `.toast` onto them.
2. Run the visual tests. All 14 light baselines must pass unchanged, which proves light mode is still the same.
3. Add the `[data-theme='dark']` block and `color-scheme`.
4. Write `lib/theme.ts` and its unit tests. Add the inline script to `index.html`.

### Phase 2: the toggle

1. Add the toggle to the sidebar foot in `Layout.tsx`, with the layout in `base.css`.
2. Add the toggle tests to `Layout.test.tsx`.
3. Look at every screen, dialog, tooltip, toast, menu, chart and state in dark mode through the Playwright MCP server, against the brand checklist. Fix any raw color by moving it onto a token.

### Phase 3: end-to-end tests

1. Add the `theme` fixture option.
2. Write `e2e/theme.spec.ts`.
3. Split `TOKENS` by mode and run the brand checks and axe scans in both modes. Fix what they find.

### Phase 4: screenshots and approval

1. Add the dark comparisons to `visual.spec.ts`.
2. Save the four screenshots in `docs/changes/dark-mode/` and show them, with the other dark screens, to the user for approval.
3. Once approved, run `npm run test:update-screenshots` to make the dark baselines and update the light ones for the toggle. Check the light diffs change only the sidebar foot.

### Phase 5: finish

1. Update `docs/spec.md` (the inverse tokens and the repository layout) and `docs/STATUS.md`.
2. Run `npm run check` until it passes.

## Risks

| Risk | What we do |
|---|---|
| **Tooltips and toasts become unreadable in dark mode.** They use `--ink` as their background with `--white` text. In dark mode `--ink` is Sea Mist, so white text would sit on light gray at about 1.4:1. | New `--inverse` / `--on-inverse` tokens: #073B4C and #FFFFFF in light mode, as today; in dark mode #0A2631 and #CDD8DB (the `--surface-raised` and `--ink` values, 11:1). The spec's table gets the two rows in Phase 5. |
| **Light mode changes by accident** (a moved token, the sidebar layout for the toggle). | The new tokens equal today's values in light mode, and the 14 approved light baselines must pass unchanged at the end of Phase 1, before the toggle exists. The toggle adds pixels to the sidebar, so the light baselines get a sidebar change. That is the one approved light change (intent: "apart from the toggle"). The user approves it with the dark screens, and the diff must show only the sidebar foot. |
| **A flash of light mode** when the page loads in dark. | The script is inline in `<head>`, not in the bundle, so it runs before the first paint. An end-to-end test blocks the app's JavaScript and checks the page is already dark. |
| **Raw colors outside the tokens** show light colors in dark mode. | The brand check's "only brand token colors" runs in dark mode against the dark set and fails on any stray color. A grep for hex and `rgb` outside `tokens.css` is part of Phase 2. |
| **Recharts or Radix set colors inline** that don't follow the tokens. | Charts already take `var(--token)` strings, which the browser resolves live. Radix and Sonner are unstyled and use our classes. Phase 2 checks each one by eye, and the dark brand checks and baselines hold them. |
| **Local storage is blocked** (private windows, browser settings). | Every read and write is in a `try`. Light mode is the fallback, and the toggle still works for the session. A unit test covers a throwing storage. |
| **Unit tests leak the mode** from one to the next through jsdom's shared `localStorage`. | `setup.ts` clears storage and the attribute before each test. |
| **Twice the screenshot tests** make the e2e run longer and give 14 more baselines to approve. | Accepted in the intent. CI skips the comparison as it does today. |
| **Faint edges in dark mode** (inputs on a dialog at 1.13:1, a dialog on the scrim at 1.24:1). | Text contrast passes. The user judges the edges when approving the screens, and any change is a token value. |

## Proof

Each intent success criterion, and the tests that prove it.

1. **`npm run check` passes**, with at least 80% coverage, at the end of Phase 5.
2. **The toggle works and is remembered after a reload**: `e2e/theme.spec.ts`.
3. **Screenshots of the dashboard and pipeline in both modes** are in `docs/changes/dark-mode/` (Phase 4).
4. **Dark baselines approved, and the light ones unchanged apart from the toggle** (unchanged at the end of Phase 1; after that only the sidebar foot differs): `e2e/visual.spec.ts` in both modes (Phase 4).

### Unit tests (Vitest)

`frontend/src/lib/theme.test.ts`:

- `readTheme()` gives `light` when nothing is stored.
- It gives `dark` when `dark` is stored.
- It gives `light` for any other stored value.
- It gives `light` when `localStorage.getItem` throws.
- `applyTheme('dark')` sets `data-theme="dark"` on `<html>` and stores `dark`. `applyTheme('light')` does the reverse.
- `applyTheme` still sets the attribute when `localStorage.setItem` throws.
- `useTheme().toggle` flips light to dark and back, and updates the mode it returns.

`frontend/src/components/Layout.test.tsx`:

- The sidebar has a "Dark mode" button with `aria-pressed="false"` in light mode.
- Clicking it sets `aria-pressed="true"`, sets `data-theme="dark"` and stores `dark`. Clicking again goes back.
- In dark mode the button shows the sun icon, and in light mode the moon.
- The toggle is not a primary button, so the page still has exactly one.

### End-to-end tests (Playwright)

New, in `e2e/theme.spec.ts`:

- **Light by default**: with empty storage, the dashboard has `data-theme="light"` and a `--bg` of #F0F4F5, and the toggle is not pressed.
- **The toggle switches at once**: clicking "Dark mode" turns the page background to #04232E and a panel to #000000, with no reload (a value set on `window` survives).
- **Remembered after a reload**: after toggling, a reload is still dark and the toggle is pressed. Toggling back and reloading is light.
- **It works on every page and across sections**: the toggle is in the sidebar on each route in `SCREENS`. Dark carries over when moving from the dashboard to the pipeline through the sidebar.
- **No flash**: with `accountable-theme=dark` stored and the app's JavaScript blocked by `page.route`, the page is already `data-theme="dark"` with a #04232E background.
- **Bad stored value**: `accountable-theme=blue` opens light.
- **Charts, dialogs and messages follow**: in dark mode, the revenue chart's gridlines are `--divider` dark, the add deal dialog is #0A2631, and a toast ("Deal added") and a tooltip use `--inverse`.
- **Keyboard**: the toggle is reached with Tab and switched with Enter and with Space.
- **Seed leaves it alone**: after toggling dark, resetting the data (the fixture's seed) and reloading, it is still dark.

Changed:

- `e2e/brand.spec.ts`: every screen and dialog in both modes, with colors checked against that mode's tokens.
- `e2e/a11y.spec.ts`: axe (WCAG 2.1 AA, including color contrast) on every screen and dialog in both modes.
- `e2e/visual.spec.ts`: all 14 comparisons in light (existing baselines) and in dark (new `-dark` baselines).

The other end-to-end tests run in light mode, as today, and must still pass.
