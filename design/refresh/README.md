# Class Finder visual refresh (direction D)

Approved 2026-12-10 on the design canvas ("Visual refresh", direction D). This changes the visual layer only: same screens, order, words and behavior, except the shortened helper text noted below. `design/tokens.json` (version 2) replaces the old tokens.

## Screens

| File | What it shows |
| --- | --- |
| `screens/phone-results.*` | Results at 390 px: header, search, applied chips, count and sort, a course box with time-first section rows |
| `screens/phone-filters.*` | Filter sheet at 390 px |
| `screens/phone-schedule.*` | Your schedule at 390 px: conflict note, week grid, your sections, register checklist |
| `screens/phone-row-edge-cases.*` | Different times on different days (CRN 31777), Saturday blocks (CRN 32306), no set times, Full |
| `screens/desktop-results.*` | 1280 px: filter panel, results, full-height schedule panel |

PNGs are 2x. The HTML files are mockups for exact sizes and colors, not code to copy.

## Colors

| Token | Value | Use | Contrast |
| --- | --- | --- | --- |
| `page` | #F7F6F3 | Page background: warm off-white, so white boxes read as paper on a desk, not cards on a dashboard. | ink 15.18:1 |
| `surface` | #FFFFFF | Course boxes, the filter panel, the schedule panel, the filter sheet. | decorative |
| `ink` | #081F40 | Text, the header fill, heavy rules under headings (SRJC Primary Blue). | on page 15.18:1; on surface 16.4:1 |
| `ink-muted` | #4E5662 | Secondary text: places, instructors, notes. | on surface 7.42:1; on page 6.86:1 |
| `rule` | #D9DDE3 | Hairlines between section rows and list items. Decorative; never the only edge of a control. | decorative |
| `box` | #C3CAD3 | Outline of course boxes and panels. Decorative: the white fill and heavy heading rule carry the shape. | decorative |
| `action` | #2D558C | Interactive and selected: buttons, selected day/time tiles, checked boxes, saved blocks on the week, links. | white text on it 7.53:1; on surface 7.53:1; on page 6.97:1 |
| `action-soft` | #E4EBF5 | Open status label and topic/filter chips background. | action-ink text 8.9:1 |
| `action-ink` | #1D3E6E | Text on action-soft (Open label, chips). | on action-soft 8.9:1 |
| `brand-red` | #AA1E2E | The red rule under the header and the favicon base. Brand moments only (SRJC Primary Red). | on ink (rule) 2.29:1 |
| `warn` | #7A4A12 | Conflicts and Waitlist: text, icons, left bars, outlines. | on surface 7.46:1; on warn-soft 6.23:1 |
| `warn-soft` | #FBE8CF | Waitlist label and conflict note background; hatched conflict blocks. | decorative |
| `full` | #3E4247 | Full label text. | on full-soft 8.4:1 |
| `full-soft` | #E9EAEB | Full label background. | decorative |
| `good` | #006B63 | Helpful tags with a check: Zero textbook cost. | on surface 6.4:1 |
| `focus` | #2D558C | 3 px focus ring, 2 px offset, on light surfaces. | vs page 6.97:1; vs surface 7.53:1 |
| `focus-on-dark` | #FFFFFF | 3 px focus ring on the navy header and dark surfaces. | vs ink 16.4:1 |

All text pairs meet WCAG 2.2 AA (4.5:1); controls and focus rings meet 3:1. Status is never color alone: every label has a word and a shape (solid square Open, outlined square Waitlist, no square Full).

## Type

- **Source Serif 4** (variable, weights 400, 600, 700): wordmark, term dropdown, page and course titles, filter group headings, and every number: times, CRNs, course codes, counts. Numbers use `font-variant-numeric: tabular-nums lining-nums`, so zeros are plain and columns align.
- **Source Sans 3** (variable, weights 400, 700): everything else. Source Serif 4's sibling, with a plain zero (replaced Atkinson Hyperlegible Next, whose slashed zero the owner didn't want).
- No monospace font. Self-host both as woff2 (`@fontsource/source-serif-4`, `@fontsource-variable/source-sans-3`, or the Google Fonts files) with `font-display: swap`.
- Sizes are in `tokens.json` under `type.groups`.

## Shape and spacing

- **Radius 2 px on everything** (boxes, panels, buttons, inputs, selects, tiles, checkboxes, status labels). **Pills (999 px) only for chips you can tap off**: search topics and applied filters.
- One level of container. A course is a white box with a 2 px navy rule under its heading; its sections are rows inside, divided by hairlines. No cards inside cards. Panels and the filter sheet follow the same rule.
- Page background is warm off-white (`page`); boxes are white.
- Spacing 4, 8, 12, 16, 24 px. Phone page gutter 12 px; desktop 24 px.

## Components

- **Header:** navy, 3 px red rule. White acorn, serif wordmark, "Unofficial community project", serif term dropdown, heart with count (phone). Desktop: term dropdown on the right; the heart's job moves to the schedule panel.
- **Course box:** code line (serif numbers, "· was PSYCH 1A"), serif title, units and transfer, "Counts for **Cal-GETC 4** · …", then the 2 px navy rule, then section rows, then "See all N sections ›".
- **Section row (time-first):** three columns: time column (96 px phone, 84 px in the schedule panel), details, heart.
  - Time column: start time large (serif 600), "to 10:15 AM" small, days in caps ("MON · WED"). One block per meeting pattern, divided by a dashed line, in weekday order (CRN 31777: Tue 6:00 PM, then Wed 9:00 AM). Weekends are just day names. No set times: "Self-paced" or "Times arranged".
  - Details: status label, format line (bold), dates in bold when not full term ("Jan 19 – Mar 19 · 9 weeks"), place and instructor, conflict line, tags, CRN with copy icon.
  - A row that overlaps a saved section gets a 3 px amber bar on its left edge plus the warning line.
- **Status label (was a pill badge):** 24 px tall, radius 2, tinted background, bold text, with a shape: ■ Open · 21 seats (action-soft / action-ink), □ Waitlist · 6 waiting (warn-soft / warn), Full · waitlist full (full-soft / full, no shape).
- **Tags:** drawn check icon plus text in `good` color, no pill ("✓ Zero textbook cost").
- **Filter tiles:** square. Selected: `action` fill, white text, no check mark. Unselected: white with a 1.5 px navy outline. Zero results: dashed outline, muted text, still focusable (`aria-disabled`). Day tiles four to a row; Morning, Afternoon, Evening full width with their definitions: "before noon · 14", "noon–5 PM · +8", "5 PM or later · +2".
- **Checkboxes:** 22 px square, radius 2, 2 px navy border; checked = `action` fill with a white drawn check. Count right-aligned in serif numbers.
- **Buttons:** radius 2. Primary: `action` fill, white text. Secondary: white with a 1.5 px navy outline. Copy buttons in the checklist are primary with the copy icon.
- **Conflict note:** `warn-soft` background, 4 px `warn` left bar, warning icon, bold "Time conflict".
- **Week grid:** caps day names, serif hour labels ("7a"), hairline grid. Saved blocks `action` fill; conflicts hatched `warn-soft` with a 2 px `warn` outline, labelled "2 classes" and the span. Weekend columns only when something meets then.
- **Desktop panels:** filter panel 260 px, sticky, scrolls inside. Schedule panel 360 px, full window height, section list scrolls inside, "Open schedule and register" pinned at its bottom. Each panel's hide arrow sits inside its header ("Filters ‹", "› Your schedule"), `aria-expanded`, tooltip. Columns 24 px apart.
- **Icons:** one drawn set in `icons/` (24 px grid, 2 px stroke, round caps), colored with `currentColor`: warning, check, external, heart, heart-filled, copy, filter, chevrons, close, search. They replace every ⚠ ✓ ↗ character.

## Copy changes

- Removed the counts explanation ("“+12” means…"). Unchecked options show "+N", checked ones a plain number. Watch whether testers understand it.
- Search hint shortened to "Use commas for more than one topic."
- Everything else is unchanged.
