# Intent: dark mode

## Problem

Accountable only has a light mode, and some people prefer a dark screen.

## Proposed outcome

A dark mode with a toggle on every page, across every section. The toggle is a sun/moon icon button with a label at the foot of the sidebar, so it sits in the same place on every page and the page headers stay as they are.

## Constraints

- Light mode stays the default, and the app remembers the choice in the browser's local storage, not the database. The saved mode is applied before the page first paints, so there's no flash of light mode, and seed and reset:empty leave it alone.
- Dark mode follows the brand skill's dark surfaces (page background #04232E, black panels and cards, Sea Mist ink).
- Light mode looks exactly as it does today, apart from the toggle.
- Colors stay in one place, as tokens, with no scattered overrides.
- Text in dark mode meets the same contrast rules as spec.md.
- Charts, dialogs and messages follow the mode too.
- No new dependencies unless the plan makes the case for one.

## Not in this change

- Following the device's own dark mode setting.
- A layout for phones.

## Success criteria

1. npm run check passes.
2. A new end-to-end test proves that the toggle works and is remembered after a reload.
3. Screenshots of the dashboard and the pipeline in both modes are saved in docs/changes/dark-mode/.
4. The screenshot comparison tests gain dark-mode baselines for the screens they already cover, approved by the user, and the existing light-mode baselines pass unchanged apart from the toggle.
