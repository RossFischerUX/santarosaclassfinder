# Design reference

Exported from the Claude design canvas ("Class Finder: search and results layouts", v2 row) and the
"Class Finder" design system on 2026-12-10. The canvas is the source; these are copies so Claude Code
can read them. If a screen and `docs/spec.md` disagree, the spec wins and the difference should be
raised, not silently picked.

## Files

- `tokens.json`: design tokens (colors, type, spacing, radius). Build the CSS custom properties from
  these values exactly. Do not invent or adjust colors; they are already checked for WCAG 2.2 AA.
- `design-system.md`: how the tokens are used, plus wording rules ("Unofficial community project",
  course vs section, and so on).
- `screens/*.png`: what each v2 screen should look like at phone width (390 px, rendered at 2x).
- `screens/*.html`: the same screens as static HTML with inline styles. Use them for exact spacing,
  sizes, colors and copy. They are mockups, not code to copy: rebuild them as React components using
  the tokens, with real semantics (buttons, lists, headings, landmarks).

## Screens

| File | Screen |
| --- | --- |
| `results` | Results with filters applied: header, search box, Filters button, chips, course cards, no-set-times box, footer |
| `filters` | Filter sheet: day and time tiles, Open seats only, Format, Counts for, Campus, Units, More, sticky "Show N" footer |
| `search` | Two-topic search ("psychology, sociology") with match labels |
| `detail` | Course detail: description, prerequisites, GE areas, sections at set times and with no set times |
| `shortlist` | Shortlist: week grid with conflicts, saved sections, registration checklist, share link |
| `noresults` | No results: what didn't match and one-change fixes |
| `rows` | Section row edge cases from the real data (multiple meetings, one-day meetings, linked lab, Staff, short terms) |
| `states` | Loading, error, stale data, empty shortlist, changed saved sections, different term, shared shortlist, save confirmation, description not available |
| `desktop-results` | Desktop (1280 px): filter panel on the left that applies live, results in the middle, live shortlist rail on the right |
| `desktop-hover` | Hovering or focusing a section previews it on the rail's week as a dashed block and names any overlap |
| `desktop-collapsed` | Both panels slid away; only their edge tabs remain; results centered at up to 760 px |
| `desktop-detail` | Course detail: course info column, sections column, shortlist rail |
| `desktop-shortlist` | Shortlist page: large week grid and section list, registration checklist beside it |
| `desktop-noresults` | No results with the panel visible; the filter each fix would change is outlined |
| `desktop-railstates` | Shortlist rail: nothing saved, many sections saved (week fits 8 AM–8 PM, list scrolls), saving while collapsed |
| `tablet-results` | Tablet portrait (820 px): the phone layout, content held to 680 px and centered |

## Layout rules by width

- **Under 900 px:** phone layout. Filters open as a full-screen sheet on phones and a side drawer on tablets, applied with "Show N". Content max 680 px, centered. The shortlist is its own page; saving shows a confirmation ("Saved. 4 sections in your shortlist", or the overlap if there is one) with a View link. It stays until the next tap or scroll, never on a timer.
- **900 px and up:** desktop layout. Filter panel (280 px) applies changes live, with counts on every option. Shortlist rail (320 px) updates live as sections are saved, flags conflicts in amber, and previews a hovered or keyboard-focused section on its week. Each panel has one control, a 44 px square button (`aria-expanded`, `aria-controls`, a tooltip with its label on hover and focus). Open, it is just the arrow (pointing where the panel will go) in the panel header's inner corner. When the panel slides away the button stays at the window edge, level with where the header was, and shows just the panel's icon with badges: the count (filters on; sections saved) and ⚠ for a conflict. (Changed after Ross's desktop review; the PNGs still show the old tall tabs.) From 1440 px the rail grows (a third of each extra pixel, up to 480 px at 1920). The choice is remembered in this browser. The "Your shortlist" title links to the shortlist page.
- **900–1279 px:** the shortlist rail starts collapsed, and only one panel is open at a time (opening one slides the other away); the middle column never drops below 480 px. **1280 px and up:** both panels start open. Tabs show a tooltip ("Hide filters", "Show shortlist") on hover and focus.
- **Panels never outgrow the window:** the filter panel and the rail are capped at the window height (`max-height: calc(100vh - 32px)`) and scroll inside themselves, so every filter is reachable without scrolling the page to the end.
- **The rail's week fits what's saved:** from the earliest start to the latest end of the saved sections (and any preview), in whole hours, at least 4 hours tall. Saturday and Sunday columns appear only when something meets then. With many sections saved, the list scrolls inside the rail while the grid and "Open shortlist" stay in view (`desktop-railstates`).
- **Preview by keyboard:** tabbing to a section's heart button shows the same preview as hovering the row.
- **Header heart on desktop** opens the rail (or moves focus to it if it's already open). It goes to the shortlist page only under 900 px.
- **Saving while the rail is collapsed:** the tab's count updates and it pulses once, and the same confirmation as on phones appears at the bottom of the window beside the tab, naming any overlap.
- **Empty rail:** "Nothing saved yet. Tap ♡ on any section to see it on your week."
- Result cards flag a time conflict with a saved section ("Time conflict with MATH 25 (saved)") at every width.
- The shortlist page keeps its address in step with the list (`/shortlist#term=202730&crns=31855,31487`, updated with `history.replaceState`), so copying the address bar shares it, the same as the Share button. Opening an address whose CRNs differ from your own list shows the shared view ("Add to mine" / "Just view").


## Motion

All motion is skipped (instant changes) when the browser asks for reduced motion.

- **Panels collapsing and opening:** width animates (280 or 320 px to 0 and back) over 200 ms, ease-out; the panel's contents fade over 120 ms; results reflow with it, never jump. Focus stays on the tab both ways.
- **Edge tabs** move with their panel as it slides; the arrow (open) and the icon (collapsed) swap at once. On hover the arrow nudges 2 px in the direction it points.
- **Save confirmation (phone):** rises 16 px and fades in over 200 ms, ease-out; fades out over 150 ms on the next tap or scroll. Never on a timer, never moves focus, announced with `role="status"`.
- **Hover preview on the rail:** the dashed block fades in over 100 ms after a 150 ms hover delay, so scanning down the list doesn't flicker. Keyboard focus shows it at once.
- **Heart:** a short scale pop (1 → 1.2 → 1, 180 ms) and the header and rail counts update. The new block on the rail's week fades in over 150 ms.


## Rules from the desktop review (2026-12-10)

**Conflicts and preview**
- Every section that overlaps a saved one says so in text, at every width: "⚠ Time conflict with MATH 25 (saved)" on saved ones, "⚠ Would overlap ENGL C1000 and MATH 25 (saved) on Tue" on unsaved ones. The heart's `aria-describedby` points at that line.
- The rail's preview never replaces the conflict banner. The dashed block appears on the week (the grid stretches to fit it, animated after the 150 ms delay) and a short preview line appears under the grid. The preview is `aria-hidden` (screen readers get the row's conflict line instead), stays until another row is hovered or focused or Escape is pressed, and is off on touch screens (`@media (hover: hover)` only).
- In the narrow rail an overlapping pair is drawn as one amber block naming both ("ENGL MATH"); the shortlist page draws them side by side. Runs of 3+ empty hours fold into a short "1 PM–5 PM · nothing saved" band.

**Filter counts**
- In groups where choices add up (days, times, format, campus): an unchecked option shows "+N" (sections it would add); a checked option shows N (how many in your results). Narrowing checkboxes (Open seats only, Zero textbook cost, Taught in Spanish) show how many of your current results have that property. Every option shows a number, 0 included; a 0 option stays focusable (`aria-disabled`, never removed). The panel says this in one line under "Filters". Screen readers hear "adds 66 sections" / "9 sections".

**Shortlist rail**
- Rows list every meeting pattern with start and end times, name any overlap in text ("⚠ Overlaps MATH 25"), and sort conflicting sections first. The course code links to its detail page.
- Changed sections: an amber notice at the top, the row says "Now full · waitlist 3" or "Cancelled by SRJC". A cancelled section loses its copy button (only "Remove") so a dead CRN can't be pasted into Bear Cub Hub. Out-of-date data and a different selected term show the same notices as on phones.
- With many saved, the list scrolls and says "N more below ↓".
- "Saving doesn't register you or hold a seat" sits under "Saved in this browser".

**Course detail**
- "Only sections that fit your filters" is on by default when filters are active, and says how many don't. Each group has its own "Show N more" button.

**No results**
- Each suggestion names the filter it changes ("Remove “5 PM or later” (Days & times)"). The matching filter in the panel gets a dashed outline and a "Suggested change" label only while that suggestion is hovered or focused. Chips and panel always agree. "Clear all filters" keeps the search topics and says so.

**Announcements, focus and the confirmation**
- One polite live region, mounted at page load and empty, carries every status: result counts (only the count, about 500 ms after the last filter change or 800 ms after typing stops), saves and removals with any overlap ("Saved PHIL 11. It overlaps ENGL C1000 and MATH 25 on Tuesdays. 5 sections in your shortlist."), and copies ("Copied CRN 31855"). No other live regions.
- When the control you used disappears, focus goes somewhere sensible: next chip, else the search box; after Clear all or a no-results fix, the results heading; after removing a shortlist row, the next row; after "Show N more", the first new course heading.
- The save confirmation sits beside the shortlist tab, never over the results column; it closes on Escape or the next keyboard move, and the page reserves its height (`scroll-padding-bottom`) while it shows. It is in the DOM right after the shortlist tab.
- Focus rings are 3 px; on dark surfaces (header, footer, confirmation) they use the `focus-on-dark` token (white).
- Visible "✓ Copied" and its accessible name change together.

**Also during the build:** `<main>` on every page with the H1 first; skip links to search, results and shortlist; the header heart is a button on desktop ("Shortlist, 4 sections, go to panel"); filter accordions are `<h3>` buttons with `aria-controls`; term and sort are native selects; the tablet filter drawer is a modal dialog with Escape; under `@media (max-height: 600px)` the panels stop being sticky; remove-with-undo on the rail and shortlist page ("Removed MATH 25 · Undo", no timer); saved sections stay on the rail even when filtered out of results; keep the scroll position after live filtering if the top card survives, otherwise go to the results heading.

The tall screens have empty space before the footer; that is the artboard height, not a design choice.
On the real site the footer follows the content.
