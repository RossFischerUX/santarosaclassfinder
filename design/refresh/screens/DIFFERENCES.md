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
