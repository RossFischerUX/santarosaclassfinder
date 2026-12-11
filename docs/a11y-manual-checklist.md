# Accessibility pass: manual checklist (build step 9)

The automated part of step 9 already runs: `npm run test:a11y` (axe-core at 390 px and 1280 px, in CI) passes
in Chromium and WebKit. Axe catches roughly a third of real problems. This checklist covers the rest, which only
a person using a keyboard or a screen reader can find.

How to use it: work on the preview deploy (or production after merge). Mark each line `[x]` pass, or write what
went wrong under it as `- FAIL: …`, with the page and the steps. About 2 hours in all.

Setup:
- **Mac keyboard:** System Settings › Keyboard › turn on "Keyboard navigation". In Safari, Settings › Advanced ›
  "Press Tab to highlight each item". Test in Safari and in Chrome.
- **VoiceOver on Mac:** Cmd+F5. VO = Control+Option. VO+U opens the rotor (headings, links, form controls).
- **VoiceOver on iPhone:** Settings › Accessibility › VoiceOver (set the Accessibility Shortcut to triple-click
  the side button). Swipe right/left moves item by item; double-tap activates; the rotor (two-finger twist) moves
  by heading.
- Start each section with saved sections cleared, unless it says otherwise.

---

## 1. Keyboard only, desktop (1280 px, Safari and Chrome)

No mouse or trackpad at all.

**Every page**
- [ ] The first Tab shows the skip links. "Skip to main content", "Skip to search", "Skip to results" and "Skip to
      schedule" each move focus where they say, and the next Tab continues from there.
- [ ] Every focused item has a visible ring, and nothing focused sits behind the header, a panel or the footer
      (WCAG 2.4.11).
- [ ] Tab order follows the screen: header, filters panel, search, results, schedule panel, footer.
- [ ] Nothing traps focus except an open dialog.

**Results (`/?q=english`)**
- [ ] Type in the search box. Comma and Enter turn the text into a topic chip. Backspace in an empty box removes
      the last chip. Each chip's ✕ removes it, and focus goes somewhere sensible.
- [ ] Filters panel: every day and time tile toggles with Space and with Enter. "Set exact times instead" works,
      and the time inputs work by keyboard.
- [ ] Collapsed groups (Counts for, Campus, Units, More) open and close with Enter/Space. Their summary updates
      after choosing.
- [ ] A dead option (count 0, dashed box) can be focused but does nothing, and it doesn't look broken.
- [ ] Applied-filter chips: removing one moves focus to the next chip, or to the search box when none are left.
      "Clear all" moves focus to the results heading.
- [ ] The sort select works with arrow keys, and the list re-sorts without moving focus.
- [ ] "Hide filters" / "Hide schedule": focus moves to the strip button; opening again moves focus to the panel
      heading.
- [ ] Course link → course page; browser Back returns to the same scroll place and focus.
- [ ] Heart: Space/Enter saves. The schedule panel updates and its week shows the block. Tabbing onto a heart
      shows the week preview at once (no hover delay).
- [ ] CRN button: Enter copies; the text becomes "Copied" with a check. Paste somewhere to confirm.
- [ ] With 2 overlapping sections saved, both rows say "Time conflict with … (saved)", and the panel notice names
      the overlap.
- [ ] Remove a section in the panel with its filled heart; "Undo" is reachable by Tab right after, and works.
- [ ] "N more below" in the panel: the list scrolls with the keyboard (Tab into it).

**Course page (`/course/ENGL%20C1000`)**
- [ ] "Show N more sections" reveals them and moves focus to the first new row.
- [ ] Linked lecture/lab (`/course/CHEM%203B`): saving one saves both, and the note says so.

**Schedule page (`/schedule`, with 3+ saved, 2 overlapping)**
- [ ] Week grid: the drawing is skipped by Tab (it's not interactive on desktop). The day-by-day list after it is
      readable.
- [ ] Registration checklist: "Copy" for each CRN works; "Open Bear Cub Hub" opens a new tab.
- [ ] Share link: the copy button works; open the link in a private window and check that "Add to mine" and
      "Just view" both work by keyboard and never overwrite the list without asking.
- [ ] Removing a row: Undo is reachable and focus lands somewhere sensible after both Remove and Undo.

**Other pages**
- [ ] About, Feedback, Privacy, Accessibility and a 404 (`/nope`): headings, links and footer all reachable.
- [ ] Term select in the header changes the term by keyboard.

## 2. Keyboard, phone layout (Safari at 390 px wide, or an iPad with a keyboard)

- [ ] Header tucks on scroll down and returns on scroll up. Shift+Tab back up through results: the focused item is
      never under the header or the search box.
- [ ] Filters button opens the sheet; focus moves into it; Tab stays inside; Escape and ✕ close without applying;
      focus returns to the Filters button.
- [ ] "Show N courses · M sections" applies and closes; the results heading count matches the button.
- [ ] Save a section: the confirmation shows at the bottom, doesn't take focus, and its "View" link is reachable.
      Scrolling dismisses it.
- [ ] Week grid on `/schedule` at 390 px: a crowded "3 classes" group is a button; it opens the sheet, which
      lists them with hearts; Escape closes it and focus returns to the group.

## 3. VoiceOver on Mac (Safari)

- [ ] Each page's title (tab title) is spoken on load and names the page.
- [ ] Rotor › Headings: one h1 per page, and the heading levels make an outline (results: course titles at h3
      under the count).
- [ ] Rotor › Landmarks: banner, main, search, complementary (filters, schedule), contentinfo. No unlabeled
      duplicates.
- [ ] Type a search: after a pause, the count is announced once ("16 courses · 16 sections"), not on every key.
- [ ] Changing a filter announces the new count once. In the phone sheet it announces a count, never "Show …".
- [ ] Day tile: heard as a checkbox with its name and count ("Monday, 564 sections, checkbox, not checked").
      Dead options are heard as dimmed.
- [ ] Section row in reading order: time, status ("Open · 12 seats"), format and units, dates, place ·
      instructor, conflict, tags, CRN button. No icon is read out (check, warning, external arrow).
- [ ] CRN button is heard as "Copy CRN 31855 (ENGL C1000)"; after a press, "Copied 31855".
- [ ] Heart is heard as "Save ENGL C1000, CRN 31855" and then as saved; the header count change is announced.
- [ ] Save confirmation text is announced without moving focus.
- [ ] External links say "(another site)" or "(opens in a new tab)".
- [ ] Week grid: the drawing is skipped; the list after it gives every block in words, conflicts included.
- [ ] Stale-data banner (preview with `CLASS_FINDER_DATA_DIR`) is read as a notice, and its link is clear.

## 4. VoiceOver on iPhone (Safari, real device)

- [ ] Swipe through the header: "Class Finder, Unofficial community project, home", term, schedule heart with
      count.
- [ ] Swipe through one result card end to end; nothing is skipped or read twice, and the "·" separators sound
      natural.
- [ ] Filter sheet: double-tap Filters; focus starts inside; swiping can't leave the sheet; the two-finger
      scrub (Z gesture) closes it.
- [ ] Day tiles toggle with a double-tap and announce their new state.
- [ ] Save from a result; the confirmation is spoken; swipe to "View" and open it.
- [ ] Schedule page: week group button, the sheet it opens, Remove and Undo.
- [ ] Rotor › Headings jumps course by course on results.

## 5. Zoom, text size and display settings

- [ ] Browser zoom 200% at 1280 px: no text cut off, no horizontal scroll except the week grid, panels still
      usable (WCAG 1.4.4, 1.4.10).
- [ ] 320 px wide (or 400% zoom): everything reflows into one column with no sideways scrolling.
- [ ] iPhone Settings › Display & Text Size › Larger Text at the largest standard size: cards, sheet footer and
      the header still fit.
- [ ] Text spacing (bookmarklet: line height 1.5, letter 0.12em, word 0.16em, paragraph 2em): nothing overlaps or
      clips (WCAG 1.4.12).
- [ ] Reduce motion on (Mac and iPhone): the sheet, panels, header tuck and save confirmation change instantly.
- [ ] Increase contrast / Windows high contrast (if a PC is handy): tiles, checkboxes and status labels keep
      their state; focus rings show.
- [ ] Dark mode on the device: the site stays legible (it's light only, so just check nothing turns unreadable).

## 6. Things to note, not pass/fail

- Places where words would help more than a fix (unclear labels, jargon).
- Anything slow enough to feel broken (more than about 1 s after typing or filtering).
- Ideas to test with classmates in step 10.

---

## Results

| Date | Who | Device / browser / AT | Sections done | Failures found |
| --- | --- | --- | --- | --- |
| | | | | |
