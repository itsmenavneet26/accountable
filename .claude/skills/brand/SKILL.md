---
name: brand
description: Accountable's brand guidelines for fonts, colors, surfaces, spacing, layout, components and tone. Use for any UI work, including specs, mockups, components and UI reviews.
---

# Accountable brand

These guidelines take priority over general design guidance, including the `frontend-design` plugin. Where they disagree, this skill wins. The "Brand" sections set the look. The sections after them say how to apply it so every screen is consistent and doesn't look generic.

## Fonts

From Google Fonts:

- **Headings and body**: Instrument Sans
- **Accent (a tagline or a quote)**: Instrument Serif
- **Code, numbers and identifiers**: JetBrains Mono

Load only the weights in use: Instrument Sans 400, 500, 600; Instrument Serif 400 (and italic if used); JetBrains Mono 400, 500. Use `font-display: swap` and a system fallback stack.

Instrument Serif is for one accent per screen at most, such as a page tagline or an empty-state line. Never use it for headings, labels, buttons or table text.

Use JetBrains Mono for money, counts, percentages, dates in tables and IDs, with `font-variant-numeric: tabular-nums` so the digits line up in columns. Use it for the figures themselves only, never for labels, headings or buttons. In running sentences, numbers stay in Instrument Sans.

## Colors

The color scheme for this product:

- **Primary**: Sea Green `#06D6A0`, Midnight text
- **Secondary**: Marigold `#FFC145`, Midnight text
- **Tertiary**: Coral `#F78C6B`, Midnight text
- **Information**: Cerulean `#118AB2`, white text
- **Highlight or alert**: Raspberry `#EF476F`, white text
- **Ink on light backgrounds**: Midnight `#073B4C`
- **Ink on dark backgrounds**: Sea Mist `#CDD8DB`

Use Sea Green, Marigold and Coral when three things sit side by side, such as pipeline stages or chart series. Add Cerulean fourth and Raspberry fifth.

### Color tokens

Define these once as CSS custom properties and use only the tokens, never raw hex in components.

| Token | Value | Use |
|---|---|---|
| `--bg` | `#F0F4F5` | Page background |
| `--surface` | `#FFFFFF` | Panels, cards, tables, dialogs |
| `--surface-sunken` | `#E6EDEF` | Inputs on a panel, table header row, hover rows |
| `--ink` | `#073B4C` | Headings and body text (10.9:1 on `--bg`) |
| `--ink-muted` | `#4F6874` | Secondary text, labels, captions (5.3:1 on `--bg`) |
| `--divider` | `#DCE5E8` | Hairlines between rows, inside a panel only |
| `--primary` | `#06D6A0` | Primary buttons and fills, Midnight text on top |
| `--primary-ink` | `#057A5A` | Sea Green as text or icon on white (5.3:1) |
| `--secondary` | `#FFC145` | Fills, Midnight text on top |
| `--secondary-ink` | `#8A5A00` | Marigold as text on white (5.9:1) |
| `--tertiary` | `#F78C6B` | Fills, Midnight text on top |
| `--tertiary-ink` | `#B4472A` | Coral as text on white (5.4:1) |
| `--info` | `#118AB2` | Fills and badges, white text, 600 weight |
| `--info-ink` | `#0E7A9E` | Links and info text on white (4.9:1) |
| `--alert` | `#EF476F` | Late, overdue, destructive. Fills with white text, 600 weight |
| `--alert-ink` | `#C7254E` | Alert text on white (5.5:1) |

Contrast rules:

- Body and small text need 4.5:1. Use the `-ink` variants for colored text, never the bright fill colors.
- Cerulean and Raspberry with white text are about 3.6–4:1, which is fine only for text that is 600 weight and 14px or larger, such as badges and buttons. For smaller text, use the `-ink` variant on a light surface.
- Never put information in color alone. A late deal has a label or an icon as well as the red.

## Surfaces

- **Light mode**: page background `#F0F4F5`, white panels and cards
- **Dark mode**: page background `#04232E`, black panels and cards

Panels are rounded with no outline. Sea Green and Marigold are too bright for small text, so darken them for headings and body copy on light backgrounds and lighten them on dark ones.

Panels are told apart from the page by the background change alone. If a panel must lift, such as a dialog, a dropdown or a card being dragged, use one soft shadow: `0 8px 24px rgba(7, 59, 76, 0.12)`. Resting cards and panels have no shadow.

Radius: `12px` for panels and cards, `8px` for buttons, inputs and menus, `999px` for pills and badges, `16px` for dialogs. Nothing else.

## Avoid

Avoid borders on one edge of panels, or single-line borders at top of page.
Avoid over-use of gradient fills.

Also avoid the things that make a UI look machine-made:

- No gradients on text, buttons or backgrounds. A chart area fill may fade from its series color to transparent; that's the only gradient.
- No glassmorphism, blur, glow or neon. No purple or indigo anywhere.
- No emoji in the UI. Icons come from one set only (Lucide), at 16px or 20px, with a 1.75 stroke, in `--ink-muted` unless they carry meaning.
- No decorative blobs, sparkles, illustrations or hero sections inside the app.
- No cards inside cards. No stat cards that are all the same with an icon in a colored circle in the top-left corner.
- No ALL CAPS anywhere, including labels, table headers and eyebrows. No eyebrow label above every heading.
- No accenting one word of a heading in italic, bold or color.
- No `→` on buttons or links, no meta strings joined with middle dots ("A · B · C"), and no "WORD — fragment" labels.
- No numbered markers (01, 02, 03) unless the content really is a sequence.
- No fade-and-slide-up entrances on sections and no hover animation on every card.
- No centered body text, except in empty states and dialogs that hold a single message.
- No placeholder copy such as "Lorem ipsum", "Welcome back!" or "Supercharge your sales".

## Type scale

One scale, used everywhere. Sizes are in px with their line heights. Don't add sizes in between.

| Role | Size / line height | Weight | Notes |
|---|---|---|---|
| Page title | 28 / 36 | 600 | One per page, -0.01em tracking |
| Section heading | 20 / 28 | 600 | Panel and section titles |
| Subheading | 16 / 24 | 600 | Card titles, dialog titles |
| Body | 14 / 22 | 400 | Default text, table cells |
| Small | 13 / 20 | 400 | Helper text, timestamps, captions |
| Label | 12 / 16 | 500 | Form labels, table headers, badges. Sentence case |
| Big figure | 32 / 40 | 500 | Dashboard numbers, JetBrains Mono |

- A heading and the description under it are a pair: heading, then `4px`, then the description in Body or Small, `--ink-muted`. The pair is then followed by `24px` before the content it introduces. Every page and every panel uses this same pattern.
- Body text lines stay under 72 characters wide.
- Weight carries hierarchy before color does. Use at most two weights in one component.

## Spacing

A 4px base and an 8px rhythm. Use only these steps: `4, 8, 12, 16, 24, 32, 48, 64`. Define them as tokens (`--space-1` to `--space-8`) and never use other values.

- **Inside a component**: 4–12px. The icon-to-label gap is 8px. Badge padding is 2px 8px.
- **Inside a panel**: 24px padding on all sides. 16px between fields in a form, and 24px between groups.
- **Between panels**: a 24px gap in grids and stacks.
- **Page**: 32px padding around the content area. 32px from the page title block to the first panel.
- **Tables**: 48px row height, 16px horizontal cell padding, 40px header row.
- **Buttons and inputs**: 36px height by default, 32px compact (in table rows and toolbars). Horizontal padding is 16px for buttons and 12px for inputs.

The same kind of gap is always the same size. If two panels are 24px apart on one page, they are 24px apart on every page.

## Layout

- A fixed left sidebar, 240px wide, on `--surface`, with the product name at the top and the five sections: Dashboard, Organizations, Contacts, Deals, Pipeline. The active item gets a `--surface-sunken` fill, `--ink` text and 600 weight. There are no colored bars on one edge.
- Content sits on `--bg` with a 1280px max width, aligned left beside the sidebar.
- Every page starts with the same header: page title and description on the left, and the page's main action (one primary button) on the right, aligned to the title's baseline.
- Dashboard: a 12-column grid with 24px gutters. Key figures in one row, then charts at 8 + 4 or 6 + 6, then activity and follow-ups. The most important number is the biggest thing on the screen.
- Align to edges. Text in neighboring panels starts on the same vertical line.

## Components

**Buttons**
- Primary: `--primary` fill, Midnight text, 600 weight. One per view.
- Secondary: `--surface-sunken` fill, `--ink` text.
- Ghost: no fill, `--ink-muted` text, sunken fill on hover. Use it for row actions.
- Destructive: `--alert` fill, white text, used only in the delete confirmation.
- Labels are verbs: "Add deal", "Save", "Delete contact". Never "Submit" or "OK".

**Inputs**
- 36px tall, `--surface-sunken` fill, 8px radius, no border at rest. On focus, a 2px `--info` ring offset by 2px.
- The label sits above the field (Label style, 4px gap). Helper or error text sits below (Small style, 4px gap). Errors use `--alert-ink` and say how to fix the problem.

**Tables**
- Inside a panel. Header row in Label style, `--ink-muted`, on `--surface-sunken`.
- Rows are divided by `--divider` hairlines, with a `--surface-sunken` hover.
- Numbers and money are right-aligned in JetBrains Mono. Text is left-aligned.
- The sort indicator sits beside the heading text. The column being sorted shows an arrow; the others show one on hover.
- Search box top-left of the panel and the "Add" button top-right, in the same toolbar row, 16px above the table.
- Row actions (edit, delete) are ghost icon buttons at the row's right end, with tooltips.

**Badges** (stage and status)
- Pill, Label style, 2px 8px. A tinted fill (the color at 18% opacity on white) with the matching `-ink` text.
- Pipeline stages in order: New = Cerulean, Qualified = Coral, Proposal = Marigold, Negotiation = Sea Green, Won = solid Sea Green with Midnight text, Lost = `--surface-sunken` with `--ink-muted`.
- Contact status: Lead = Cerulean, Qualified = Marigold, Customer = Sea Green.
- Late or overdue: Raspberry tint with `--alert-ink` text and a clock icon.

**Pipeline cards**
- White, 12px radius, 16px padding, no shadow at rest. 8px between cards.
- Deal name in Subheading weight at Body size, organization in Small `--ink-muted`, value in JetBrains Mono on its own line. Close date at the bottom in Small.
- A late card gets an "Overdue" badge and a 2px `--alert` ring all the way round, never an edge bar.
- While dragging: the lifted shadow, a 1° tilt at most, and a sunken slot where it will land.
- The column header shows the stage name, the count, and the total and expected values in JetBrains Mono.

**Charts**
- Series colors in the brand order: Sea Green, Marigold, Coral, Cerulean, Raspberry.
- No chart borders and no background fill. Gridlines in `--divider`, horizontal only. Axis labels in Small, `--ink-muted`.
- Values on axes and in tooltips have a currency and short units ("$48k", "$1.2M").
- Every chart has a section heading and a one-line description saying what it shows.

**Dialogs**
- 480px wide, 16px radius, 24px padding, lifted shadow, over a `rgba(7, 59, 76, 0.4)` scrim.
- Title (Subheading), description (Body, muted), then content, then actions right-aligned: secondary first, then primary.
- A delete dialog names the record and says what happens to the linked records, for example "Its 5 contacts and 3 deals are kept without an organization."

**Empty, loading and error states**
- Empty: a short line saying what will appear here and a button to add the first one. Instrument Serif is allowed here.
- Loading: skeleton blocks the size of the content they replace, in `--surface-sunken`. No spinners for whole pages.
- Error: what went wrong in plain words, and a "Try again" action.

## UX principles

- **One main action per screen.** It's the only primary button, and it sits in the same place on every page.
- **Show the state.** Hover, focus, active, disabled, selected, loading and error states are designed for every interactive element. Focus is always visible.
- **Fast feedback.** Changes show at once (optimistic updates), with a small toast to confirm: "Deal moved to Proposal." Toasts go bottom-right and disappear after 4 seconds; a deletion toast offers "Undo" if possible.
- **Keyboard friendly.** Every action can be reached with Tab, Enter opens a row, Escape closes a dialog, and `/` focuses the search box.
- **Click targets** are at least 32px tall, and there is at least 8px between targets.
- **Motion** is quick and quiet: 150ms for hovers, 200ms for dialogs and menus, `ease-out`. Nothing bounces. Respect `prefers-reduced-motion`.
- **Spend boldness in one place.** The dashboard's main figure and charts are the memorable part. Everything around them stays quiet: tables, forms and lists are plain and disciplined.
- **Consistency over novelty.** The same thing looks and behaves the same everywhere: the same badge for a stage on the deals table, the pipeline and the dashboard.
- **Forms**: one column, logical order, sensible defaults (a new deal's probability comes from its stage), required fields marked, and validation on blur and on submit.

## Writing in the UI

- Name things the way a salesperson would, not how the system is built: "Follow-ups", not "Activity records with due dates".
- An action keeps its name through the whole flow: the button says "Delete deal", the dialog's button says "Delete deal", the toast says "Deal deleted".
- Errors say what happened and how to fix it. They don't apologize and are never vague.
- An empty screen says what goes there and offers the action to add the first one.
- Every piece of text does one job. Cut filler and helper text that repeats the label.

## Formatting

- Money always has its currency: `$12,500` in tables, `$12.5k` in charts and on cards. No cents unless the value has them.
- Percentages: `60%`, no decimals.
- Dates: `12 Mar 2026` in tables, "in 3 days" or "2 days overdue" for follow-ups, with the full date in a tooltip.
- Names and labels in sentence case: "Expected revenue", not "Expected Revenue".

## Tone

Plain business English. Short labels, no jargon, no exclamation marks. Money is always shown with its currency.
Down-to-earth language without LLM smells like "It's not X. It's Y." and overly profound pithy statements where not needed.

## Before calling UI work done

Check each screen against this list:

- [ ] Only tokens are used for color, spacing, radius and type. No raw values.
- [ ] Every heading and description pair has the same gaps (4px, then 24px).
- [ ] Panel padding is 24px and the gaps between panels are 24px on every page.
- [ ] Numbers are in JetBrains Mono, right-aligned in tables, with their currency.
- [ ] Text contrast is at least 4.5:1, and colored text uses the `-ink` variants.
- [ ] No outlines on panels, no edge bars, no gradients, no emoji, no purple.
- [ ] One primary button per view, in the page header.
- [ ] Hover, focus, empty, loading and error states all exist.
- [ ] The copy is plain, short and free of exclamation marks.
- [ ] No all-caps labels, no `→` on buttons, no middle-dot meta strings.
- [ ] Screenshot each screen (Playwright) and look at it before saying it's done.
