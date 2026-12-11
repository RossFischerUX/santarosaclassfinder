# Built vs. mockup, per refresh step

Screenshots of the running site sit beside each mockup as `<mockup>.built-390.png` and
`<mockup>.built-1280.png` (2x, the same state every time: search "psychology", Mon/Tue/Wed mornings,
four saved sections: AJ 22, AJ 55, NRM 72 = CRN 31777, ADED 739 = CRN 32306). Screens with no
mockup (`course-detail`, `no-results`) are captured too. Each step is its own commit, so earlier
screenshots are in git history.

## Steps 1–2: tokens and fonts

- Done: every custom property now comes from tokens.json v2 (old names removed: surface-raised, line,
  border-strong, accent*, waitlist*, info*, font-mono, text-display/title/heading/label/crn, space-6/8,
  radius-sm/md). Fonts self-hosted in `src/fonts/` (latin + latin-ext, `font-display: swap`).
- Differences: everything else (layout, pills, radius on boxes now 2 px, row structure, glyph icons)
  is still the old design until step 4.

## Step 3: icons

- Done: `components/Icons.jsx` now draws only the refresh set (paths copied from `icons/`, the C2PA
  metadata left out). Every ⚠ ✓ ↗ ✕ ♡ ↓ in the UI is an icon: warning lines, checks on "Copied",
  "Link copied" and "Saved with its lab", external-link arrows, chip close buttons, the rail's
  "N more below" chevron, the heart in the rail's empty text (read as "the heart"). Strings lost their
  glyphs; the words are unchanged.
- Differences: the search icon inside the search field and the filter icon on the Filters button
  come with the header/search restyle (step 4); the rest of the layout is still the old design.

## Step 4a: header and search band

- Done: navy header, 3 px red rule, 26/30 px mark, serif wordmark (19/22 px) and term select
  (16/17 px, 2 px radius, white 75% outline), square count badge on the heart. Search field with the
  search icon and 1.5 px navy outline, pill topic chips, Filters button with the filter icon, pill
  applied-filter chips, square sort select. Hint shortened to "Use commas for more than one topic."
- Differences:
  - The Filters button keeps its applied-filter count (the mockup shows none), so "Add a topic"
    wraps under the chip sooner at 390 px.
  - Clear all wraps to its own line when the chips fill the row (the mockup does the same with three
    chips).

## Step 4b–c: course box, section rows, status labels and tags

- Done: course box (white, 1 px `box` outline, 2 px navy rule under the heading), serif code line
  "PSYC C1000 · was PSYCH 1A", serif 22 px title, "Counts for **Cal-GETC 4 · …**" (was a teal tag),
  "See all N sections ›". Section rows are time-first: 96 px time column (start serif 20/600, "to …"
  serif 14, days in caps), one block per meeting pattern and time in weekday order with a dashed
  divider (CRN 31777: Tue 6:00 PM, then Wed 9:00 AM; CRN 32306: two Saturday blocks). 3 px amber bar
  on rows that overlap a saved section. Status labels with a shape (■ Open, □ Waitlist, none for
  Full; "waitlist full"/"no waitlist" moved into the Full label). Tags are a check icon and green
  text, no pill. "CRN" muted, number in serif `action` blue.
- Differences (to keep every element and word):
  - The row keeps the section's units: "**In person** · 3 units" (the mockup drops units from rows).
  - Words come from the app, not the mockup: "Online, self-paced" (mockup "Self-paced" + "Online"),
    "Times arranged with the instructor", date ranges as "Jan 19 – Mar 19 (9 weeks)". The mockup's
    "lecture Tue, lab Wed" for 31777 isn't in the data (both meetings are "Class").
  - A lab/lecture or "Online, live" label sits above a block's start time when the section has
    mixed meeting kinds; the mockups have no such case.
  - One-day-only sections (ADED 730) show "One-day meeting" in the time column and the dates line
    in bold in the details.

## Step 4d: filter sheet and desktop filter panel

- Done: sheet header with a serif 24 px "Filters" and a 2 px navy rule; serif 19 px group headings;
  square tiles (1.5 px navy outline, `action` fill when picked, no check mark, dashed `box` outline
  and muted text at zero, still focusable with `aria-disabled`); days four to a row, Morning /
  Afternoon / Evening full width with their definitions; counts in serif numbers; drawn 22 px
  checkboxes (native ones come back in Windows high contrast so the check stays visible). Desktop
  panel 260 px, schedule panel 360 px at 1280, columns 24 px apart, 2 px navy rule under each panel
  title. The counts explanation ("“+12” means…") is removed (README copy change).
- Differences:
  - The sheet keeps "Clear all" in its header (the mockup shows only the close button).
  - The panels' hide arrows stay 44 px squares (the mockup draws 40 px) for the 44 px tap targets.
  - Zero-count options show "+0" where the mockup shows "0": the app's existing count rule
    (unchecked options always show "+N").

## Step 4e: schedule page and the full-height schedule panel

- Done: serif 30 px page title; conflict note with `warn-soft`, 4 px `warn` left bar, warning icon
  and bold "Time conflict"; week grid in a white box with caps day names, a 2 px navy rule over the
  hours, serif hour labels ("7a", "12p"), hairline day columns, saved blocks in `action`, conflicts
  hatched `warn-soft` with a 2 px `warn` outline. "Your sections" rows are time-first (96 px time
  column; serif code line, serif course title link, conflict, units · format · place, status label,
  filled navy heart; 3 px amber bar on conflicting rows). Register checklist: serif step numbers and
  24 px serif CRNs, primary Copy buttons with the copy icon. Desktop schedule panel: 360 px, the
  window's full height, rows time-first with an 84 px time column, "Open schedule and register"
  pinned at the bottom, conflict notes with the icon and left bar.
- Differences:
  - The rows keep the section's units, format and place on one line ("3 units · In person · Kunde
    Hall 203, Santa Rosa"), like the mockup, plus "Noncredit, no units" where it applies.
  - The panel rows keep the course title and units under the code (the mockup shows only the code).
  - Hour labels changed from "9 AM" to "9a" as the README asks; they're hidden from screen readers
    (the list after the grid says the times in full), so nothing read aloud changed.
  - Week block conflicts are hatched `warn-soft` and white (the mockup's lighter stripe, #FFF7EC,
    isn't a token).
  - The desktop term select is 44 px tall (mockup 42) and the header's home link 44 px, for tap targets.

## Step 4f: everything else (course detail, no results, states, footer)

No mockup for these screens; they follow the README rules.

Done: course title in the serif page-title style with the code above it in serif numbers, a 2 px navy rule under the course head, serif band headings ("About this course", "18 sections"), section group headings in the caps days style, the "Only show sections that fit" checkbox drawn like the filter checkboxes (native again in forced colors), GE areas on the detail page in ink (green is kept for helpful tags with a check), no-results title serif, fix buttons with the 1.5 px navy outline and serif counts, stale banner with the 4 px warn bar, skeleton lines radius 2, error / not-found / about / feedback / privacy / accessibility titles in the serif.

Screenshots: `course-detail`, `no-results`, `not-found`, `about` (`.built-390.png`, `.built-1280.png`).

Differences:
- The "No set times" box keeps its `action-soft` fill: the README has no rule for it and it is the one box on the results page, so it stays one level deep.
- The results count line ("0 courses · 0 sections") stays in the sans, as in the mockups, so Atkinson's slashed zero shows there.

## Review round 1 (owner feedback)

- "Your schedule" in the panel: no resting underline; it underlines on hover.
- Week grid: the day hairlines were spaced as if the hour-label column were subtracted twice, so blocks looked like they ran into the next day. Fixed; blocks sit inside their columns.
- Copy now follows the mockups' cuts:
  - The Days & times intro is gone.
  - The desktop panel no longer shows the "Days" and "Times" legends; screen readers still hear them. The phone sheet keeps them, as in phone-filters.png.
  - Open seats: "Hides N waitlisted or full".
  - No hints under the format options or "Include noncredit courses". The desktop panel uses the short labels "Times arranged" and "Include noncredit".
  - Collapsed groups read "Any GE or transfer area", "Any campus" and "Any".
  - The sheet button reads "Show N courses · M sections" on one line.
  - Chips read "Mon, Wed" and "Morning" / "Afternoon" / "Evening".
  - Rows drop the section's units when they match the course line.
  - Dates read "Jan 19 – Mar 19 · 9 weeks".
  - Self-paced rows show "Self-paced" in the time column, "Online" on the format line, and "No set meeting times" where the place goes.
  - Panel rows show the course code, the overlap note and the CRN, with no title or units.
  - Schedule page rows read "4 units · place", without "In person".
  - Checklist steps are shortened to the mockup's wording.
  - One saved note: "Saved in this browser. Saving doesn’t register you or hold a seat."
- Phones and tablets: the header sticks. It slides away while you scroll down and comes back on scroll up, when you tab into it or when you save a section. The search band sits under it. Desktop is unchanged.
- Not done: the mockup's "In person · lecture Tue, lab Wed" (31777) needs a meeting-type line the rows don't build yet.

## Review round 2 (owner feedback)

- Body font is now Source Sans 3 (Source Serif 4's sibling, plain zero, 29 KB latin subset), in place of Atkinson Hyperlegible Next. The round-1 font patch (`tools/plain-zero.py`) is removed.
- Open seats only: no count beside it; its line says what it does. A zero count still makes it a dashed, `aria-disabled` row.
- The Days and Times legends are hidden on the phone sheet too; screen readers still hear them.
- Schedule panel rows show the course title and units again.
- The "Times arranged with instructor" format filter is gone. Those sections count under how they're taught (in person, or online self-paced) and still show in the no-set-times box.
- HyFlex has its explanation back: "Join in person or online, live".
- The filter sheet's button counts what the results list shows ("Show 6 courses · 8 sections"), not the sections with no set times in the box below it. When only the box has sections, it reads "Show 26 sections with no set times".

## Pre-merge review fixes

- Phone header slides with its sticky `top`, not a transform, so the save confirmation inside it stays at the bottom of the screen.
- Phone search band: once it sticks under the header, the "Use commas…" hint hides (Ross's review). The band keeps its place in the page, so nothing jumps.
- Filter group summaries ("Selected: Petaluma · 34") count the same listed sections as the Show button and the results heading.
- Schedule page: an in-person section with no room listed still says "In person".
- The filter sheet announces a count ("Plus 26 sections with no set meeting times"), not the button's "Show …".
- Phone scroll padding always leaves room for the header, tucked or not, so tabbing backwards never ends behind the header as it slides back (WCAG 2.4.11).
- Section rows: screen readers hear a separator between place and instructor again.
- Schedule panel week condensed (Ross's laptop review): hours 40/28 px → 32/22 px, day row tighter. 362 → 280 px for an 8 AM–8 PM week.
- Phone schedule week condensed too: 40 px hours when the week covers more than 6 hours (was 56), day row closer to the grid. 722 → 524 px for an 8 AM–8 PM week.
- Schedule panel: no rule under its title; the week's rule under the days is the only one (Ross's review).
- Schedule panel: 8 px above the week (was 12); one hairline under the week (no ink rule there, per Ross), replacing the two that stacked.
- Desktop side panels size from where they start (useFitWindow), so at the top of the page their bottom isn't below the window; the schedule panel's button and note are pinned to its bottom (Ross's review: the button loaded just out of view).
- Schedule panel footer tighter: 4 px between the button and the note, 8 px under the note.
- Schedule panel conflict notices are one line ("AJ 22 and NRM 72 overlap Wed"); times and dates are in the rows and read to screen readers.
- The hover preview's dashed note floats over the top of the list, so nothing below it moves.
