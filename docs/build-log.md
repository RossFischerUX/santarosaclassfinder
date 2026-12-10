# Overnight build log

Build tasks 3–9 from `docs/spec.md`, done one at a time by subagents on the `build-overnight` branch
(worktree `../srjc-class-search-build`), starting 2026-12-10 2:00 AM PT. Nothing here is merged to `main`.

Each task adds a section: what was built, decisions made where the spec or screens were unclear,
deviations from the designs, and open questions for Ross.

## Ground rules

- Spec wins over screens (design/README.md). Conflicts are decided by the spec and logged here.
- Tokens only from design/tokens.json; UI text only in src/strings/en.js.
- No changes to scripts/ or data/.

## Skeleton alignment + Task 3: Search (2026-12-10)

**Part A, skeleton vs new design rules** (`9416067`)
- Focus rings 3 px / 2 px offset; header and footer use `--color-focus-on-dark`.
- Header term picker is always a native `<select>`, even with one term.
- `src/components/Announcer.jsx`: `AnnouncerProvider` + `useAnnounce()`; the one polite live region, mounted empty
  at load. `src/data/useLoadAnnouncements.js` speaks loading / "Spring 2027 classes loaded. 985 courses · 2,316 sections." / errors.
  Removed `role="status"` / `role="alert"` from the count line, loading and error states.
- Layout: under 900 px the column is 680 px centered; 900 px+ uses the desktop breakpoint (column 760 px until task 8
  adds panels). Fixed the footer text not centering (`margin: 0` was overriding `margin-inline: auto`).
- `src/components/SkipLinks.jsx`: "Skip to search" + "Skip to results" on `/`, "Skip to main content" elsewhere.
  They move focus themselves (no `#hash` in history). **Shortlist skip link: add in task 6/8** when the rail/page exists.

**Part B, search**
- `src/lib/search.js` (MiniSearch 7.2, pre-approved; ~7 kB gzipped). Fields: code (C number, old number, and
  compact forms `engl1a`, `englc1000`, `engl 1000`), title, subject + subject name, instructors ("First Last"),
  description. Commas = OR topics; words in a topic = AND; prefix match for 2+ letters, small typo allowance only
  on 7+ letter words. Descriptions are searched in a second pass with whole words only and returned separately.
- Ranking: code hit (topic has a number) > exact subject ("math", "english") > other subject/code > title > instructor,
  then the order topics were typed. Subject matches list in catalog order; others by score. Renumbered courses sort
  by their old number, so PSYC C1000 (was PSYCH 1A) and ENGL C1000 lead their subjects.
- Performance: index ~40 ms in Node on this Mac, ~100 ms in the dev browser pane; a 4-topic search is ~2 ms.
  The default list does not need the index, so it is built in idle time after first paint (or immediately when the
  page opens with `?q=`), cached per term object. Dev builds log `[search] index for … in N ms`.
- `src/lib/format.js` (+ words in `t.format`): days ("Mon & Wed", runs of 3+ collapse to "Mon–Fri"), time ranges,
  dates, seats, place/instructor line, tags, units, transfer, Cal-GETC tags, simple "Requires X", section sort.
  21 tests against real CRNs in `data/202730.json` (results/search/rows mockup sections).
- UI: `SearchBox` (chips inside the box, comma/Enter commits, Backspace on empty removes the last chip, focus to
  next chip or the box after removal), `CourseList` (20 per page, "Show N more courses", focus to first new heading),
  `CourseCard`, `SectionRow`, `CopyCrn` ("✓ Copied" for the visit, announced), `DescriptionMatches`
  (search.png's "Also mention your topics in the description" with "Show N courses"), placeholder `/course/:id`.
- URL: `?q=psychology, sociology`. The first keystroke from an empty search and each chip change are history steps;
  typing within a topic replaces. Back/links re-parse every topic into chips.
- Count line is an `h2#results` ("21 courses · 69 sections") so "Skip to results" and later focus rules have a target;
  course cards are `h3`. Counts are announced 800 ms after typing settles.

**Decisions**
- Dates: full term = starts within 3 days of the term's usual start and ends no more than 7 days before its usual end
  (bounds = most common dates of part-of-term "1"). Late start ≤ 31 days that runs to the end → "Starts Feb 16";
  anything else → "Feb 22 – May 21 (13 weeks)" (weeks = calendar weeks touched). Matches results/search/rows PNGs.
- "Open · N seats" above 10, "Open · N seats left" at 10 or fewer (design-system.md); waitlist with 0 waiting reads
  "Waitlist · no one waiting yet"; full adds "waitlist full" or "no waitlist" to the detail line.
- Online self-paced detail line is just the instructor(s); live online says "Meets online at set times" (the mockup's
  "Meets on Zoom" isn't in the data).
- Kind labels (Class/Lab) appear only when a section mixes kinds; linked sections show "Lecture"/"Lab".
  Weekly patterns sharing days and kind merge ("8:00–11:50 AM and 1:00–4:50 PM"). One-day meetings group by date.
- "Noncredit · free" is in the course meta line instead of a tag on every row (rows.png shows it as a row tag).
- Card prerequisite line only for a single plain course ("Requires ITAL 1"); complex ones (placement, OR, concurrent)
  are left for the detail page.
- Match labels ("Matches “psychology”") show only with 2+ topics; with only description hits those become the list,
  labelled "Mentions “x” in the description". Counts in the headline are main matches only (as in search.png).
- No-match state is a minimal message; task 7 builds the real no-results page.

**Deviations / gaps for later tasks**
- No Filters button, filter chips or sort select yet (task 4). Hearts render `aria-pressed="false"` and do nothing (task 6).
- Linked lecture+lab pairing banner ("Take these together…") not built: `linked` codes (A1 lecture, B1 labs) need
  pairing rules; task 5/6.
- No "Time conflict" lines (needs the shortlist, task 6). No "See all" link on single-page courses (card shows all);
  a course with ≤3 sections has no link to its detail page yet. Question for Ross: should every card link to detail?
- 93 sections carry their own `title` (special topics); not shown yet.

## Task 4: Results and filter sheet (2026-12-10)

**Built**
- `src/lib/filters.js` (+ 21 tests in `filters.test.js` on `data/202730.json`): section facts (one format per section,
  weekly timed meetings, campus, units, GE keys), matching (OR within a group, AND across), `applyFilters` (a course shows
  with only its matching sections; while a day/time filter is on, sections with no set weekly times go to the box),
  `filterCounts` (every option, 0 included; ~2 ms for all 2,316 sections), chips, sort, URL read/write, term options.
- `FilterGroups.jsx` (each group is its own export so task 8 can put them in the desktop panel; controlled, no apply logic),
  `FilterSheet.jsx`, `AppliedFilters.jsx`, `NoSetTimesBox.jsx`, `SortSelect.jsx`; `ResultsPage` owns URL state;
  `SearchBox` takes an `after` slot (Filters button); `CourseCard` takes `sections` and links its heading.
- Format per section: `timesArranged` with no weekly times → Times arranged; online with weekly times → Online, live, else
  self-paced; hybrid; HyFlex; everything else in person. Untimed sections are self-paced, arranged, or "other" (34: one-day-only
  workshops, hybrid/HyFlex with no times yet).
- Days & times: a section fits only if every weekly meeting is on picked days and inside the merged picked times
  (Morning ends by noon, Afternoon noon–5 PM, Evening starts 5 PM or later). One-day meetings are ignored. "Set exact times
  instead" swaps the tiles for From/To native selects (half hours, 6 AM–midnight).
- URL: `?q=psychology,+sociology&days=tue,thu&time=evening&open=1&format=in-person,hybrid&ge=cal-getc&campus=petaluma&units=3&ztc=1&spanish=1&noncredit=0&sort=time`;
  defaults write nothing; custom range is `time=1730-2100`. Commas and spaces are left unencoded so it reads well. Each
  applied change is a history step; sort replaces. Unknown campus/GE keys are dropped.

**Decisions**
- Counts: unchecked option in a group with picks → "+N"; picked option, or any option in a group with nothing picked → N in
  results. For days/times with nothing picked, N = results that meet on that day / at least partly in that time (not "only
  that day"), so Mon isn't a dead 0 when nothing meets on Mondays only. Narrowing checkboxes (Open seats, ZTC, Spanish) count
  results with the property as if the box were off. Noncredit counts as an add-up option (+N when unchecked). Counts for and
  Units add up too (OR groups). 0 options: `aria-disabled`, click does nothing, dashed/muted.
- Day tiles show counts (the mockup's don't; spec says every option shows a number). Open seats keeps the "Hides 121…" line
  and adds its number on the right.
- Counts for: Transfer (UC, CSU), Cal-GETC (Any + each area present, with names), Other patterns (Any IGETC / Any CSU GE /
  Any AA/AS) as single options. Units: six ranges (<1, 1–1.5, 2–2.5, 3–3.5, 4–4.5, 5+); picked runs merge ("1 to 4.5 units").
- Chips: one for days ("Only Tue, Thu"), one per time tile ("5 PM or later"), one per GE option and campus, one for
  units, format (only when not all), and each More option. The Filters button count = number of chips.
- Collapsed group summaries: selected → "Selected: Any Cal-GETC area · 131" (131 = sections in results); nothing selected →
  the two largest options ("Online 34 · Santa Rosa 25"). All groups are `<h3>` disclosure buttons; Days & times, Format and
  More start open. "Open seats only" is a single row between groups, as in the mockup.
- Sheet: `role="dialog" aria-modal` portalled to `<body>`, page behind made `inert`, Tab wraps, Escape/✕/backdrop close
  without applying, focus starts on the "Filters" title and returns to the Filters button. Not native `<dialog>`
  `showModal()`, because that would make the one live region (outside the page) inert and the count wouldn't be heard. Footer:
  "Show 79 courses" / "133 sections · 16 at set times" (the second part only while a day/time filter is on, as in filters.png).
  The draft count is announced 500 ms after the last change; the page's count 500 ms after an applied change. No other
  announcements (removing a chip announces nothing but the new count).
- Tablets (600–899 px): the same dialog slides from the right as a 420 px drawer over a dimmed page (done here, not task 8).
- Results heading counts only the listed (timed) results while a day/time filter is on, like results.png ("16 courses · 16
  sections") while the sheet says 79 courses; the box adds the rest.
- No-set-times box text: only self-paced → the mockup's sentence with "fit your schedule"; mixed → "116 self-paced online and
  1 with only one-day meetings or times not set yet, in 69 courses… Self-paced ones fit your schedule…". Its button is a
  disclosure (`aria-expanded`) that shows the cards right after the box.
- Sort (native select): Best match (only while searching; the default), Course number (default without a search), Start time
  (earliest matching weekly start; untimed last), Most open seats.
- Every card's code/title heading links to `/course/<id>`; "See all N sections" (N = all the course's sections) shows when the
  course has more sections than the card shows. Both links carry the filter part of the query (`?days=tue,thu…`, no `q`/sort)
  so task 5 can default to "Only sections that fit your filters".
- Per-topic counts line ("psychology 17 courses · sociology 6") is hidden while filters are on (those counts ignore filters).
- New `--mockup-*` values: backdrop (ink 45%), sheet title size, group title size/line, drawer width.

**Deviations / gaps**
- "Online, live" hint says "Online at set times" (mockup "On Zoom"; Zoom isn't in the data, as in task 3).
- Zero results: minimal "No sections match your filters" + "Clear all filters" button (keeps topics, focus to heading);
  task 7 builds the real page. If every match is in the no-set-times box, the heading reads "0 courses · 0 sections" with the box below.
- Desktop (900 px+) still uses the Filters button + drawer; task 8 replaces it with the live panel using `FilterGroups`
  exports and `filterCounts`/`applyFilters`. Desktop Clear all should only sit beside the chips (spec).
- Sort select is wider than the mockup's (its width follows the longest option, "Most open seats").
- Verified at 390 px (results, sheet, groups, keyboard Tab wrap/Escape/focus return, chip-removal and Clear all focus, Back
  restores filters, zero results) and 820 px (results, drawer). Reduced motion relies on the global rule in app.css.

**Questions for Ross**
- AA/AS, IGETC and CSU GE are one "Any … area" option each; want individual AA/AS areas (names needed)?
- Day tiles with counts: OK, or keep them count-free as in the mockup?

## Task 5: Course detail (2026-12-10)

**Built**
- `src/lib/course.js` (+ 8 tests in `course.test.js` on `data/202730.json`): `countsFor` (Cal-GETC tags; IGETC, CSU GE,
  AA/AS areas; C-ID), `prerequisiteText` (drops Banner's repeated "ART 7B Prerequisite:"), `sectionUnits` (linked A1
  lecture + its B1 labs as one unit), `unitOpen`, `seatSummary`, `detailGroups` (set times / no set meeting times, open
  first, rest behind "Show N more", filter fit with "N don't fit").
- `src/pages/CoursePage.jsx` (loading/error/not-found/ready, document title), `CourseInfo.jsx` (H1 code + title, "Was
  ENGL 1A", units · transfer, counts for, About this course, missing-description box from states.png),
  `CourseSections.jsx` (count, seats line, Register in Bear Cub Hub, fit checkbox), `SectionGroup.jsx` (per-group
  "Show N more sections (waitlisted or full)", focus to the first new row), `BackToResults.jsx`, `ExternalLink.jsx`
  (moved out of the footer). `SectionRow` gains `full` (all patterns, every one-day date, special-topic title, attribute
  notes, section notes) and a focusable ref.
- `CourseCard` links carry `state.from` (results path + query). Layout scrolls to top on PUSH to a new page (Back keeps
  the browser's scroll restore) and focuses `<main>` without scrolling.

**Decisions**
- Back link is a bar under the header ("‹ Back to results", as desktop-detail.png), not inside the header as in
  detail.png: the spec keeps the header identical on every page (term select included), and at 390 px "Results" +
  name + term + heart squeezed the "Unofficial community project" line to three lines. It sits outside `<main>`, so the
  H1 stays first. Clicking it uses `navigate(-1)` when we came from results (scroll comes back), else goes to
  `state.from` or `/` + the filter query.
- A section with no open seats in its group: the group lists everything (no button hiding the whole group).
- Linked sets: one unit "Take these together: the lecture and one of its 2 labs." (CHEM 12B/3B have 2 labs per lecture,
  so the mockup's "a lecture and its lab. Saving one saves both." only shows for a single lab). Open = lecture open and
  at least one lab open. Fits filters = lecture fits and at least one lab fits; only the fitting labs are listed.
- Fit checkbox hint lists the filters: "26 sections don't fit: Only Tue, Thu · 5 PM or later". Toggling announces the
  shown count. Untimed sections always "fit" day/time filters (same rule as results); they sit in their own group.
- "Was PSYCH 1A" without "before Fall 2025" (no date in the data). Older patterns read "Also counts for the older UC and
  CSU transfer pattern (IGETC 4), CSU general education (CSU GE D and D9) and SRJC associate degree areas (AA/AS 4 and D)."
- Prerequisite text is Banner's wording minus the code prefix (some read oddly, e.g. AGRI 56 "Course Completion with a
  grade of C or higher or Current Enrollment in any of…"); not rewritten.
- 900 px+: info column (360 px) and sections side by side in a 1000 px page; bands become bordered cards from 680 px.
  Task 8 adds the rail and should narrow this. New `--mockup-*`: detail title 26/32, label column 112 px, info column,
  detail page max.

**Verified** at 390 px: PSYC C1000 (vs detail.png), ENGL C1000 with `?days=tue,thu&time=evening` from a results card
(1 timed fits, 26 don't, uncheck shows all 49, Back link restores `?q=engl+c1000&days=…`), CHEM 12B (two linked sets),
NRM 84 CRN 31812 (field trips by date, section note), AGRI 56 (2–4 units, times arranged), ADED 731.3 (noncredit · free,
Staff, room TBA), unknown id (not-found), Show more focus, Tab order. 1280 px two columns. No course in the data lacks a
description; the box was checked by a temporary local override (reverted).

**Gaps / for later tasks**
- Hearts unwired (task 6). Task 6 must decide what "saving one saves both" means when a lecture has 2 lab options.
- Desktop-detail's group headings ("6 fit your filters") and "Show 2 more at set times (outside your filters)" are a
  different model from the phone rule; kept the phone model (checkbox + per-group "Show N more"). Task 8 may revisit.
- No rendering test for the missing-description state (no JSX test runner); logic tests only.

## Task 6: Shortlist (2026-12-10)

**Built**
- `src/lib/shortlist.js` (+ 14 tests in `shortlist.test.js` on `data/202730.json`): store shape per term
  (`localStorage["classfinder.shortlist"] = { v: 1, terms: { "202730": [{ crn, code, title, savedAt, snap }] } }`, where `snap`
  is a slim copy of the section: times, seats, place, linked code, no notes), add/remove/undo-restore, linked
  lecture+lab (`saveGroup`, `removalGroup`), conflicts (`meetingBlocks`, `overlapsBetween`, `findConflicts`, `wouldOverlap`,
  `overlapPhrase`) that compare weekday, time **and** date ranges (one-day meetings by their date), "changed since saved"
  (`sectionChange`: cancelled / times / seats worse), units total, share hash build/parse, week frame/rows/lanes.
- `src/data/Shortlist.jsx`: `ShortlistProvider` + `useShortlist()` (localStorage as an external store, follows other tabs,
  memory fallback when storage is blocked; entries resolved against today's data, else the saved copy, so the page works
  offline) and `useConflictLine(section)`.
- `SaveHeart.jsx` (aria-pressed, "Save ENGL C1000, CRN 31855", pop), `SectionRow` (now takes `course`; conflict line with
  the heart's `aria-describedby`; lecture note), `SaveConfirmation.jsx` (in the header right after the heart),
  `SiteHeader` (live count, "Shortlist, N sections", badge pop), `SkipLinks` ("Skip to shortlist"; on /shortlist "Skip to
  registration checklist"), `pages/ShortlistPage.jsx`, `components/shortlist/{WeekGrid,ShortlistRow,RegisterChecklist,ShareButton}.jsx`,
  `pages/PrivacyPage.jsx`. Strings in `t.shortlist`, `t.privacy`, `t.section`.

**Decisions**
- Linked lecture + lab (CHEM 3B, 12B): a lab's heart saves the lab and its lecture ("Save CHEM 12B lab, CRN 31354, with its
  lecture, CRN 31296"). A lecture with several labs has no heart; its row says "To save this lecture, save one of its labs."
  (or "✓ Saved with its lab (CRN 31354)"). A lecture with exactly one lab shares the pair's heart (none in Spring 2027 data;
  covered by a test). Removing a lecture removes its saved labs; removing a lab removes the lecture unless another of its
  labs is still saved. Both CRNs go in the checklist. Units count the lecture only.
- Conflict lines: saved rows "⚠ Time conflict with MATH 25 (saved)", unsaved rows "⚠ Would overlap ENGL C1000 and MATH 25
  (saved) on Tue". Page banner per pair: "ENGL C1000 and MATH 25 overlap Tue & Thu, 6:00–6:50 PM, for the whole term."
  ("from Feb 9 to May 21" when the overlap is part of the term; "on Sat Mar 6" for one-day meetings) + "See other MATH 25
  sections" (the second of the pair).
- Save confirmation: shows at every width for now (task 8 moves it beside the rail tab on desktop). Dismissed by the next
  pointer-down outside it, scroll, Escape, any key while focus is outside it, or route change; never a timer (a 300 ms
  fallback only finishes the fade-out if the animation can't run). It is not a live region: the save is spoken through the
  one live region ("Saved PHIL 11. It overlaps … on Tue. 5 sections in your shortlist."). The page reserves 96 px at the
  bottom while it shows. Removing via a results heart announces "Removed …" and shows no confirmation.
- Week grid: weekly meetings only; one-day meetings and no-set-time sections are listed under the grid. Runs of 3+ empty hours
  fold into a "12 PM–5 PM · nothing saved" band (the README gives this for the rail; used on the page too, because a
  9 AM + evening list was ~11 hours tall on a phone). Sections that share a time sit side by side; amber with ⚠ only when
  they really clash (dates included). The drawing is `aria-hidden`; a visually hidden by-day list follows it.
- Rows: conflicts first, then by time. Detail line is the place parts + seat text ("In person · Emeritus Hall 1610, Santa
  Rosa · Open · 23 seats"); the mockup drops "In person"/campus. No copy button on page rows (the checklist has them);
  `ShortlistRow` has `showCopy` for the rail. Cancelled rows strike the times, say "Cancelled by SRJC", have a text
  "Remove" button and are left out of the checklist.
- Changed sections notice lists cancelled / new times / now full / now waitlist (only changes for the worse; reopening is not
  news). A "Got it" link updates the saved copies (cancelled ones stay until removed), otherwise the notice would never go away.
- Remove: "Removed MATH 25 · Undo" sits under "Your sections" (no timer; replaced by the next removal); focus goes to the next
  row, else the previous, else the H1. Undo puts items back in place and focuses the first restored row.
- Shared links: if the link's CRNs differ from your list for that term, the H1 reads "Shortlist shared with you" with the
  "Add to mine" / "Just view" panel (no second heading) and the shared list below, read-only (its hearts save to your list).
  "Just view" leaves a "You’re viewing a shared shortlist" line with "Add to mine" / "Show my shortlist". The address keeps the
  shared hash until you choose; in your own view it follows your list via `replaceState` (keeping router state). A link for
  another open term switches the term; one for a term no longer listed says so. Share button: the share sheet on touch
  devices, else copies the link ("✓ Link copied", announced).
- Different-term notice ("You’re looking at Fall 2027…") lists other *open* terms with saved sections; lists for ended terms
  stay in storage but are not shown.
- Offline: if classes fail to load, the page shows the saved copies with a note and "Try again" (the error state's promise).
  If even terms.json fails, the newest saved term is shown.
- Privacy page: plain text, including the spec's sentence verbatim. It says "no cookies for tracking" (true now; analytics is
  still an open question in the spec).
- New `--mockup-*`: week hour 3.5rem, label column 44px, week text 11/13px, checklist CRN 22/28px, checklist number 26px,
  confirmation shadow, confirmation amber edge #F2B661 (not a token).

**Verified** at 390 px with real CRNs (31855, 31487, 31442, 31244, 32524, 31812, CHEM 12B 31354/31296 and 31358/31356):
hearts on detail and results, overlap confirmation (matches states.png), conflict lines and describedby, linked save/remove,
page vs shortlist.png, remove + focus + Undo, shared link (ask → Just view → Add to mine), changed/cancelled notice (by editing
localStorage: CRN 39999 cancelled, a moved STAT time, CHEM saved as open), Got it, empty state, privacy page, keyboard save
(Enter) and Tab closing the confirmation. 1280 px renders in the centered column. Different-term notice not seen live (only
one open term).

**Gaps / for task 8**
- Rail: reuse `WeekGrid` (add a compact variant: one amber block naming both in a 320 px column; `compact` prop exists but has
  no styles yet), `ShortlistRow` (`showCopy`), `useShortlist()`; skip link "Skip to shortlist" should target the rail; header
  heart becomes a button on desktop; move the confirmation beside the rail tab.
- The linked lecture and its lab can land apart in the time-sorted list (each says which CRN it goes with).
- No JSX tests (no runner); the logic is tested.

**Questions for Ross**
- OK that "Got it" clears change notices (except cancelled)? The mockup has no way to dismiss them.
- Folding empty hours on the phone page too (not only the rail)?

## Task 7: No results and other states (2026-12-10)

**Built**
- `src/lib/noResults.js` (+ 11 tests in `noResults.test.js` on `data/202730.json`):
  - `explainNoResults({ hits, allHits, filters, options, topics })`: what didn't match, one-change fixes with counts, removals
    that don't help, and `rankBlockers` (active filter groups ordered by how many sections each turns away).
  - `explainNoMatches({ topics, search, filters })`: a search that found nothing; offers single words from a several-word
    topic that do match ("Search for “basket” instead · 7 courses").
- `src/components/NoResults.jsx`: both variants per noresults.png. Its heading is `h2#results`, so fixes, Clear all and
  Clear search send focus to the results heading like everywhere else; the count is spoken by the existing one live region.
- `src/pages/InfoPage.jsx` replaces `PlaceholderPage` (deleted): About, Accessibility, Send feedback and a real 404 page
  (`*` route: "Page not found" with "Search classes" / "Open your shortlist"). Text in `t.about`, `t.accessibility`,
  `t.feedback`, `t.notFound` (same shape as `t.privacy`); `t.pages` removed.
- Format chip reads "No self-paced online" when one or two formats are left out (noresults.png), else "Format: …" as before.

**How fixes are found**
- Candidates: each applied-filter chip removed; each left-out format put back ("Include self-paced online (Format)"); "Allow
  every format" when 2+ are out; for groups with several OR picks (time tiles, Counts for, Campus) the whole group cleared,
  since removing one pick only narrows. Each is run through `applyFilters`; those returning sections are ranked by courses,
  then sections; up to 4 shown. Duplicates (same resulting filters) dropped.
- "Search all courses, not just “photography”" (keeps filters) is offered last, after the fixes that keep the search, even
  when it brings back more: dropping the topic changes what the student is looking for.
- Plain-words reason: the filter that removed the most and by itself leaves nothing ("Photography courses don’t fit Tue & Thu
  evenings this term."; for days/times this means no section *with set times* fits). If no one filter explains it: "There are
  9 “photography” sections, but none fit all your filters together. “Counts for” rules out the most: 8 of 9 sections."
- Counts on each suggestion show both words (bold "3 courses", small "3 sections"); the mockup shows only sections.

**For task 8 (hand-off)**
- Every fix has `target: { group, option }` (documented at the top of `noResults.js`), also rendered as `data-group` /
  `data-option` on the button. `NoResults` takes an optional `onPreview(target | null)`, called on hover/focus and
  leave/blur. Task 8 only needs to keep that target in state and draw the dashed outline + "Suggested change" label on the
  matching panel control. Groups: daytime, open, formats, ge, campuses, units, more, search.

**States reviewed against states.png**
- Loading, can't load (Try again / Open shortlist), stale banner, empty shortlist, changed/different-term/shared shortlist,
  save confirmation and description-not-available already matched; no changes. Stale banner keeps its "Open Bear Cub Hub ↗"
  link (not in the mockup; useful) and says "Tuesday at 6:17 AM" (the shared update phrase).
- Live regions: still only the Announcer (checked in the browser: one `aria-live` element). Async announcements: load
  progress/result/error once (useLoadAnnouncements), counts after filters/typing, saves, copies. Zero results announce
  "No sections match your filters." / "No courses match “…”."

**Typo search:** heading "No courses match “underwater basket weaving”", hint to check spelling or search by subject/number,
word fixes, and "Clear search" (or "Clear search and filters" when filters are on; one history step). Decided over a plain
"Clear all" label because it says what it clears.

**Verified** at 390 px: photography + Tue/Thu + 5 PM or later + Open seats + no self-paced (matches noresults.png: same two
fixes, "Removing “Only Tue, Thu” or “Open seats” alone still shows nothing."), fix click → URL, focus on heading, count
announced; Back + Clear all filters keeps `?q=photography`; underwater basket weaving with and without Cal-GETC 1A; Cal-GETC 2
+ Spanish (no search); loading skeleton; 404; Accessibility. 1280 px renders in the centered column. Tue/Thu + 5 PM + Open
seats + Cal-GETC 1A without a search is *not* zero (EMLS 10, ENGL C1000), so it shows results.

**Gaps**
- A client-side 404 still returns HTTP 200 (Vercel rewrites every path to index.html). Fine for users; crawlers see 200.
- No JSX tests (no runner); the logic is tested.

**Questions for Ross**
- Send feedback: there's no public contact address yet, so the page says feedback is coming soon (no form, no mailto).
  What address or tool should it use? The Accessibility page's "Report a problem" points there too.
- Should "Search all courses, not just “x”" be offered at all, or only when no filter fix exists?

## Task 8: Desktop layout (2026-12-10)

**Built**
- `src/lib/panels.js` (+ 4 tests): which side panels are open. Defaults: both open from 1280 px; 900–1279 px the rail starts
  collapsed and opening one closes the other (if both were left open at a wider window, the one opened last wins). Stored in
  `localStorage["classfinder.panels"]` (a layout preference, not student data). `layoutDayCompact` in `shortlist.js` (+ 1 test):
  the rail's week draws a clashing pair as one amber block naming both subjects.
- `src/data/Desktop.jsx`: `DesktopProvider` (in `main.jsx`) with `useDesktop()` (900 px / 1280 px media queries, which page has
  which panel, open/close with focus handling, header-heart `openRail`, the filter-panel portal slot), `usePreviewApi()` (stable
  hover/focus/clear functions rows call) and `usePreview()` (only the rail reads it, so hovering doesn't re-render every row).
- `src/components/desktop/`: `EdgeTab` (disclosure button, aria-expanded/controls, arrow flips, count + ⚠ when collapsed,
  tooltip on hover/focus that Escape hides, one pulse), `FilterPanel` (portal into the slot before `<main>`, `FilterGroups`
  applied live, the counts line, no Clear all; scrolls an outlined suggestion into view inside the panel), `ShortlistRail`
  (title links to /shortlist, summary, stale/different-term/changed notices, one conflict banner per pair, compact week, preview
  line, "not on the grid" sentence, rows conflicts-first, Remove + Undo, "N more below ↓", Open shortlist and register, the
  saved-in-this-browser line, empty state), `RailRow`.
- `App.jsx`: `.desk` row = [filter slot] [main] [rail]; footer content widens to 1232 px. `WeekGrid` gains `compact` and
  `preview` (dashed blocks on top; the grid stretches, 150 ms). `FilterGroups` takes `highlight` (dashed outline + "Suggested
  change" label on the exact option, or on the group when it is collapsed or the fix changes the whole group).
- `SectionRow` previews on hover (150 ms delay) and heart focus (at once), only with `(hover: hover)` and the rail open; the
  hovered row gets a soft accent background. Escape, leaving the page or closing the rail clears it.
- Header heart: a button on desktop pages with the rail ("Shortlist, 4 sections, go to panel"), opens the rail or focuses its
  heading; a link to /shortlist everywhere else. "Skip to shortlist" targets the rail heading (or its tab when collapsed).
- Save confirmation on desktop rail pages renders right after the rail tab, only while the rail is collapsed, bottom right,
  with "Show shortlist" (opens the rail). With the rail open there is no box (the rail updating is the feedback).
- Live filtering keeps the scroll position when the course at the top of the view is still listed, else scrolls to the results
  heading; focus stays in the panel; counts are announced through the one live region (unchanged).
- Course detail: rail on the right; info + sections go side by side by a container query (≥ 760 px of page), so they stack when
  the rail is open at narrow desktop widths. Shortlist page: list and week left, checklist + share in a card beside it (sticky);
  rows become two columns (course/place | times/conflict); "‹ Back to results" bar shows on desktop only.
- New `--mockup-*` values (desktop-*.html): desk max 1232, gap 40, middle min 480, panel 280, rail 320, tab 32 + shadow, panel
  title 18px, rail hour 40/28 px, rail list min 150, fade, preview fill (white 70%), checklist column 420.

**Decisions**
- **Conflict, for Ross:** focus on panel open/close. Spec "Motion" says focus moves to the panel heading on open and back to the
  strip on close; design/README.md "Motion" says focus stays on the tab both ways. Followed the spec (README says the spec wins).
  A panel closed because the other opened sends focus to its tab only if focus was inside it.
- Rail rows add a filled-heart Remove (README "remove-with-undo on the rail"); the mockup rows have only the copy button. To
  fit 320 px, a row is [code][CRN][♥] / times on their own full-width line / overlap. Times use the same headline as everywhere
  ("Tue & Thu · 5:00–6:50 PM"; mockup has no dot).
- The rail's week uses 40 px hours, 28 px when it covers more than 6 hours; with weekend columns, block text drops to 10 px.
  When the week is very tall (e.g. 9 AM–8 PM with Saturday), the list keeps ~3 rows and the whole rail scrolls inside itself.
- The desktop save confirmation sits bottom right beside the collapsed tab; at 1280 px with filters open there isn't room
  beside the results, so it overlaps the right edge of the results column (the page reserves its height with
  scroll-padding-bottom, as on phones).
- Filter groups in the panel keep their disclosure buttons (Days & times, Format, More start open); the mockup shows those three
  as plain headings. Day tiles are 4 per row, time tiles stacked, as in the mockup.
- Panel contents get `visibility: hidden` after the 200 ms slide, so a collapsed panel is out of the tab order and the
  accessibility tree. Visually hidden text inside the scrolling panels needed `position: relative` on the scroller.
- No cross-fade of results on live filtering (the list re-renders in place); the scroll rule keeps the view steady.

**Verified** (dev server, built-in browser) at 1280×800 (both panels, hover preview PHIL/ETHS, collapsed both vs
desktop-collapsed, no results "photography" + Tue/Thu + evening + open + no self-paced: Evening tile outlined on hover, course
detail PSYC C1000 vs desktop-detail, shortlist page vs desktop-shortlist, many saved: "6 more below ↓", empty rail), 1024×768
(rail collapsed by default; opening it closes filters, focus on its heading, stored), 900×800, 820×1100 (phone layout, Filters
button, no panels), 390 px (results, sheet button, detail, shortlist page, save confirmation in the header). Keyboard: tab order
skip links → header → filter tab → panel → results → rail tab → rail; Tab onto a heart previews at once, Escape clears; Enter on a
heart with the rail collapsed shows the confirmation right after the tab and the tab label "Show shortlist, 5 sections, 1 time
conflict"; header heart focuses the rail heading. No console errors. `npm test` 138 pass; build OK.

**Gaps**
- desktop-detail's group headings ("At set times · 6 fit your filters") and "Show 2 more at set times (outside your filters)"
  still use the task 5 model.
- Pulse and width animations were checked by eye only; reduced motion relies on the global rule.
- No visual check under Windows high contrast; edge tabs and dashed outlines use borders/outlines, so they should survive.

**Questions for Ross**
- Focus on panel open/close (above): spec or README?
- OK to add Remove (filled heart) to rail rows?
- The desktop save confirmation over the edge of the results at 1280 px with filters open: acceptable, or move it elsewhere?

## Task 9: Accessibility pass (2026-12-10)

**Built**
- `npm run test:a11y` (`playwright.config.mjs`, `tests/a11y.spec.mjs`): builds, serves `dist/` with `vite preview` (port 4179),
  runs axe-core (`wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa`) at 390×844 and 1280×800 on: results (empty, search + filters,
  with saved sections), filter sheet open (phone), course detail (ENGL C1000 with/without filters, CHEM 12B), shortlist with
  seeded saved sections (built from today's data via `makeItem`) and empty, both no-results variants, About, Privacy,
  Accessibility, Feedback, 404, and the save confirmation showing. Plus: exactly one live region; nothing animates under
  reduced motion. Waits for animations to finish before measuring contrast. New devDependencies: `@playwright/test`,
  `@axe-core/playwright` (the standard pair; dev only, nothing ships). `npm test` is unchanged (node --test only).
- `.github/workflows/ci.yml`: pull requests and pushes to main → Node 22, `npm ci`, `npm test`, `npm run build`, Playwright
  Chromium, `npm run test:a11y`. fetch-data.yml untouched (its GITHUB_TOKEN commits don't start CI).

**axe found and fixed** (only one rule failed, on every page): `label-content-name-mismatch` (2.5.3).
- Header home link had `aria-label="Class Finder, home"` hiding the visible "Unofficial community project"; now the name is the
  visible text plus hidden ", home". No-results fix buttons had a reordered `aria-label`; now the name is the visible text in
  reading order with hidden full stops between parts (`t.noResults.fixSep`; `fixLabel` removed).
- After that: 35 checks pass, 0 violations, at both sizes.

**Manual review fixes**
- 44 px targets: CRN copy buttons (32 px), chip ✕ (32 px), filter chips (36 px) and text-style buttons (22 px) get an invisible
  44 px hit area (`::after`), no visual change. Changed-sections link and "Got it" and the shortlist notice buttons → 44 px.
- Filter group disclosure names read "Counts for, Transfers to CSU 49 · …" (hidden comma; was "Counts forTransfers…").
- Forced colors: filled buttons (Filters, Show N, primary), the no-set-times box, rail notices, linked-pair note, shortlist
  notices, tab and checklist counts, the footer and the hovered preview row now keep an edge. Checked with Playwright
  `forcedColors: 'active'`: picked tiles show the 4 px border, badges/chips/tags keep edges.

**Gaps from earlier tasks**
1. Desktop save confirmation never covers the results now when there's any other room. `confirmationPlace` in `lib/panels.js`
   (+ tests) measures the live layout: beside the tab when ≥190 px is free right of the results (narrow widths stack the
   button under the text); else over the bottom of the open filter panel (1280 px with filters open lands here); else left of
   the results. Re-measured on resize, `#main` resize and panel transitions. Still right after the rail tab in the DOM (it
   closes on the next key anyway, so the visual/DOM mismatch when it sits on the left isn't reachable by Tab).
   **Limitation:** 900–~1300 px with *both* panels collapsed has no free column; there it still sits beside the tab over the
   results' right edge (page keeps `scroll-padding-bottom`, closes on next key/tap). The caller's "within the rail's column"
   idea doesn't fit: a collapsed rail is 0 px wide.
2. Course detail now follows desktop-detail.png at every width (no spec conflict: the checkbox stays, spec only requires it):
   group headings "At set times · 6 fit your filters" while "Only sections that fit" is on; each group's "Show N more"
   also holds that group's sections outside the filters: "Show 2 more at set times (outside your filters)", mixed →
   "(1 outside your filters, 7 waitlisted or full)"; only closed → the old "(waitlisted or full)". A group with 0 fitting
   sections shows its heading and button. Kept our hint "26 sections don't fit: Only Tue, Thu · …" over the mockup's
   "· 10 more don't" (it names the filters). `detailGroups` returns `onlyFit`, `closed`, `outsideCount` (+1 test).
3. Results cross-fade on filter/sort changes (opacity 0.25→1, 200 ms, `.results-fade`), not on typing; none with reduced
   motion. Opacity only, so the scroll rule from task 8 is unaffected.
4. 404 still returns HTTP 200 on Vercel. Left as a known limitation: the fix (rewrite only the known routes, ship a copy of
   index.html as `404.html`) means listing every route in vercel.json and can't be tested here without the Vercel CLI.

**Verified by hand** (dev server, built-in browser + Playwright) — checklist
- [x] Tab order at 1280: skip links → header (white rings) → filters tab → panel → search → sort → cards (link, CRN, heart) →
  rail tab → rail. At 390: skip links → header → search → Filters → cards. Rings 3 px everywhere; focus-on-dark on ink.
- [x] Filter sheet: focus to title, Shift+Tab wraps to "Show N", Escape closes, focus back on Filters; page `inert`.
- [x] Escape closes the save confirmation and edge-tab tooltip; live filtering keeps focus on the checkbox.
- [x] Focus after controls disappear: course "Show N more" → first new row; shortlist Remove → next row + "Removed PSYC 9 · Undo".
- [x] Live region (one): "4 courses · 7 sections" after a panel filter; "Saved PSYC C1000. 1 section in your shortlist.";
  "Removed PSYC 9. 3 sections in your shortlist."
- [x] Headings: H1 first in `<main>` on every page. On desktop results the filter panel's "Filters" H2 comes before main's H1 in
  the document (the panel is a named `aside` before `<main>`); acceptable, noted for the SR test.
- [x] Landmarks: banner, Filters/Your shortlist asides, main, search form (`role=search`), back-bar nav, Site nav, contentinfo.
- [x] Icon buttons all have names; aria-pressed (hearts), aria-expanded/controls (edge tabs, filter groups, no-set-times box).
- [x] Reflow: no horizontal scroll at 320 px on 11 pages (and at 1280). 200% zoom of 1280 = 640 px = phone layout.
- [x] Reduced motion: emulated; 0 elements with a transition or animation left. Forced colors: emulated, screenshot checked.
- **Needs Ross with a real screen reader (VoiceOver on iPhone + Mac, NVDA on Windows):** count announcements while typing and
  filtering (timing, no double reads); save/overlap sentences; filter tiles read as checkboxes with "adds 66 sections";
  sheet as a modal (VoiceOver rotor stays inside); edge tab state changes; the week grid's hidden by-day list; the course
  "Show N more" focus landing; the copy "✓ Copied" name change; 0-count options read as dimmed; Windows High Contrast for real.

**Questions for Ross**
- 1280 px with filters open: the confirmation sits over the bottom of the filter panel. OK, or prefer it beside the tab over
  the results' edge (the old behaviour)?
- Course detail now uses the desktop-detail grouping at all widths. OK on phones too?

## Desktop review fixes (Ross, 2026-12-10)

Files: `src/components/desktop/EdgeTab.jsx`, `ShortlistRail.jsx`, `FilterPanel.jsx`, `src/components/shortlist/WeekGrid.jsx`,
`src/lib/shortlist.js` (+test), `src/data/Desktop.jsx`, `SectionRow.jsx`, `SaveHeart.jsx`, `SaveConfirmation.jsx`,
`src/lib/panels.js` (comment), `src/strings/en.js`, `src/styles/app.css`, `design/README.md`.

1. **Wider rail:** `--mockup-rail: clamp(320px, 320px + (100vw - 1440px) / 3, 480px)`: 320 up to 1440, 373 at 1600, 480 at
   1920. The results column keeps its 760 px cap (712 px at 1440 with both open).
2. **Week blocks name the course** ("NRM 72", "ENGL C1000", the same `course.id` the cards show), on the rail, the shortlist
   page and the preview. Each code is its own line and may break only between subject and number (`.week__code`,
   `word-break: keep-all`). A 50-minute class on the rail's short hours gets tight lines (`.is-short`) so both lines fit.
   A merged clash block shows the codes that fit and "+N" for the rest (the clash is spelled out above the week).
   The phone grid drops the start time when blocks share a column (as before). Known gap: 3-way clashes on the phone grid
   are ~15 px lanes, so their codes clip (they did before too; the by-day text list has them).
3. **Hover preview goes away:** leaving a results row clears the preview after 120 ms; entering the next row cancels that,
   so moving down the list swaps without a blank flash. The heart's blur clears it; focus shows it; Escape still clears.
   The preview is not interactive (it's on the rail's week, `aria-hidden`), so there's nothing to move into.
4. **Edge tabs redesigned:** one 44 px square per panel. Open: just the arrow, quiet, in the header's inner corner (header
   keeps room for it; the filter panel's header is now sticky so the arrow never covers a filter). Collapsed: raised button
   at the window edge (12 px in), level with where the header was, with the icon and corner badges (count; ⚠ for conflicts).
   Tooltip shows the label on hover/focus, Escape hides it. Names unchanged ("Show shortlist, 9 sections, 3 time conflicts").
   The save confirmation now only keeps clear of the tab's edge offset (the tab is at the top, the box at the bottom), so it
   sits under the tab at 1280 with filters collapsed instead of jumping to the left gutter.
   Alternatives considered (not built): a tab straddling the panel border like a sidebar handle; a slim rail of icons
   (filters, shortlist) that stays when panels collapse, VS Code style.

Verified at 1280/1440/1920 (Playwright, real Spring 2027 data, 9 sections incl. CHEM 3A + 12B and ENGL 50 + C1000):
screenshots in the scratchpad `review/`. `npm test` 140 pass; `npm run test:a11y` 35 pass.
Noticed, not changed: the collapsed tab counts saved items (9, linked lab/lecture included) while the rail summary says
"7 sections" (active ones).

## Review 2 fixes (Ross, 2026-12-10)

Files: `src/lib/shortlist.js` (+test), `src/lib/format.js` (+test), `src/data/Shortlist.jsx`, `src/data/Desktop.jsx`,
`src/pages/ResultsPage.jsx`, `src/pages/ShortlistPage.jsx`, `src/components/shortlist/WeekGrid.jsx`, new
`WeekGroupSheet.jsx`, `RegisterChecklist.jsx`, `ShortlistRow.jsx`, `desktop/RailRow.jsx`, `desktop/ShortlistRail.jsx`,
`SectionRow.jsx`, `src/strings/en.js`, `src/styles/app.css`.

1. **One count:** `shortlistCount(items, liveSections)` in src/lib/shortlist.js: saved sections still in the schedule.
   Used by the header badge and name, the collapsed tab badge and name, both summaries, the save confirmation and every
   announcement. Finding: the rail summary already counted a linked lecture and lab as 2 (two CRNs to register); the
   mismatch Ross saw came from sections SRJC cancelled (counted on the badge, not in the summary). Cancelled sections
   now count nowhere; they stay listed and flagged until removed. Before the data loads, every saved item counts.
2. **Checklist → week highlight:** hovering a checklist row or focusing its Copy button rings that section's blocks
   (2 px white gap + 3 px ink ring; Highlight outline in forced colors) and fades the others to 30%. Clears on leave/blur.
3. **Units on every section:** `formatSectionUnits(section)`: "3 units", ranges as "1–3 units" (126 variable-unit
   sections), "Noncredit, no units" (0), linked lecture (Banner "0–5") shows the top, "5 units"; linked lab
   "Lab, units counted with the lecture" (decided: says why there's no number, and matches the totals, which skip labs).
   Shown in result/detail section rows (start of the detail line), rail rows, shortlist rows, the checklist ("CHEM 3A ·
   3 units") and the hover preview ("Preview: CHEM 12B, 5 units, …").
4. **Titles on week blocks:** a title line under the code, one line with ellipsis, when the week is ≥ 420 px wide (≥ 560
   with a weekend), i.e. a day column of about 76 px, via a container query on `.week`, and the block has room for the
   extra line (page: 65+ minutes, since the start time stays; rail: 2 lines). Measured: the rail's week is ~373 px at a
   1700 px window (66 px days: titles would show ~7 letters), ~446 px at 1920, so on the rail titles appear from about
   1800 px windows, not 1700. Phones (week ~336 px) keep codes only. Merged/side-by-side blocks keep codes only.
5. **Filter scroll:** the old code kept the course at the top of the view in place (scroll anchoring by hand), which
   left you deep in the list when Morning was turned off. Now, before any filter change (panel, chips, Clear all,
   phone sheet, no-results fix) the page notes whether the view is below the top of the results; after it, it scrolls
   the results heading to just under the search band only in that case. At the top nothing moves. The band's height
   (chips row appearing/going) is re-read before scrolling, so the heading never ends up under it. Browser scroll
   anchoring is off (`overflow-anchor: none` on html). Focus stays on the checkbox/tile; chip removal keeps its rule.
6. **Dead checkboxes:** an unchecked option with 0 gets a hand-drawn dashed box (native checkboxes can't be dashed),
   2 px #7C8285 (3.8:1). Same as dead tiles, which are dashed (Ross said "dotted"; kept one style). Still focusable,
   aria-disabled, count text stays.
7. **Resize:** `html.is-resizing` (set on resize, removed 150 ms after the last one) turns off every transition inside
   `.desk`, so the rail's width (it grows with the window) and a panel auto-closing at 1280 follow the window at once and
   the tab never drifts from the panel. Measured during 1920↔1280 resizes: tab stays 6 px in from the panel edge.
8. **Phone week groups (< 768 px, shortlist page):** `groupCrowded()` merges a run of overlapping blocks into one
   "⚠ N classes" button (with its time range when tall enough) when it needs 3+ lanes, or 2 lanes under 64 px each
   (always the case at 390). Tapping opens `WeekGroupSheet`, a small bottom sheet on the filter sheet's pattern (portal,
   page inert, focus to its title, Tab trapped, Escape/✕/backdrop close, focus back to the block or the page title if the
   group broke up): code and title, days and times, units, heart to remove (Undo shows on the page). The week drawing
   stays hidden from screen readers except these buttons. Desktop/tablet grids unchanged.

Verified (Playwright + built-in browser, real data, CHEM 3A, CHEM 12B lecture + lab, ENGL C1000, MATH 25, plus
ADED 731.2 for a 3-way clash): counts 5 everywhere; highlight on hover/focus and cleared; units; titles at 1280/1920 page
and 1920 rail; Morning on/off at top (no move) and scrolled (to results top); dashed checkboxes; resizes.
`npm test` 143 pass, `npm run test:a11y` 35 pass.

## Brand: mark, favicons, manifest, link preview (2026-12-10)

Files: `design/brand/` (copied as-is from the main checkout), new `public/` (favicon.svg, favicon-16/32.png,
apple-touch-icon.png, icon-192/512.png, og-image.png, mark-white.svg, mark-navy.svg, site.webmanifest), `index.html`,
`SiteHeader.jsx`, `ShortlistPage.jsx`, `desktop/ShortlistRail.jsx`, `InfoPage.jsx`, `App.jsx`, `app.css`.

- Marks are served from `public/` as plain `<img alt="">` (decorative, never a button), no links into design/.
  Header: mark-white 32 px, 8 px to the words (a quarter of its height), phones too: the 390 px header doesn't overflow.
  Empty shortlist page: mark-navy 48 px in place of the outline heart (the heart stays the save button); rail empty state
  32 px; About: 64 px beside the title and lead (`<InfoPage mark>`), 16 px clear space.
- index.html: SVG favicon + 32/16 PNG, apple-touch-icon, manifest, og:type/title/description/image (+1200×630),
  twitter:card summary_large_image + twitter:image, absolute https://santarosaclassfinder.vercel.app/og-image.png.
- Manifest `display: "browser"` (decided): this is a website to look things up in and register elsewhere, not an app;
  standalone would hide the address bar people use to share links. theme #081F40, background #F5F6F7 (page surface).
- `dist/` has every root file; vercel.json's rewrite only applies when no file matches (filesystem first), and the
  site plugin only touches /data/. All icons, manifest and og image return 200 in dev; no 4xx on any page.
- Open question: the brand README pairs the mark with "Nothing stashed yet"; the built copy is "Your shortlist is empty"
  (page) and "Nothing saved yet" (rail). Copy not changed; say if you want "Nothing stashed yet".

## Review 3 fixes (Ross, 2026-12-10)

Files: `src/strings/en.js`, new `src/components/shortlist/useWeekHighlight.js`, `RegisterChecklist.jsx`, `ShortlistPage.jsx`,
`desktop/ShortlistRail.jsx`, `desktop/RailRow.jsx`, `WeekGrid.jsx` (comment), `src/styles/app.css`.

1. **Empty states:** page and rail headings are both "Nothing stashed yet" (brand README); the lines under them unchanged.
2. **Rail highlight:** `useWeekHighlight()` is the one mechanism, used by the checklist and the rail: highlight = the
   hovered row, else the row holding focus. Hover and focus are tracked apart, and blur inside the same row is ignored,
   so Tab from Copy to the heart keeps the ring (measured: no frame without it), and the pointer leaving doesn't drop a
   focus highlight. Rail rows pass the handlers through `RailRow` to its `<li>`. Merged clash blocks ring when they
   contain the CRN. Preview blocks (dashed) never fade, so a rail highlight and a results preview show together
   (verified at 1920: focus in a rail row + hover a MATH row = ring + 4 preview blocks).
   Noticed: when a preview leaves while the pointer is already on the rail list, the preview line and week shrink, the
   list moves up, and the highlight follows the row now under the pointer (no blank frame). Option if it bothers you:
   keep a preview alive while the pointer is on the rail.
3. **Units in results:** already shown on this branch at the start of each section row's detail line ("3 units · In
   person · …"), at 390 and 1280; checked CHEM 12B ("5 units", "Lab, units counted with the lecture"), ADED ("Noncredit,
   no units"), AGRI 56 ("2–4 units"). `main` has no results page yet, so production/main can't show them. No change.
4. **Indent:** section rows and "See all N sections" sit under the course header, indented: 12 px margin + 12 px padding
   on phones (text 24 px in vs the header's 16), 16 + 16 from 600 px (32 px). A 2 px `--color-line` guide down their left
   edge (inset shadow, so the desktop hover preview's 4 px accent bar replaces it). Hearts stay 44 px, 5 px from the card
   edge; no overflow at 390. Course page not changed: its rows sit under group headings in their own band, not a course
   header.

Verified with Playwright and real Spring 2027 data at 390x844, 1280x800, 1920x1080. `npm test` 143 pass, build ok,
`npm run test:a11y` 35 pass.

## Launch and backlog (2026-12-10)

PR #2 merged and live at https://santarosaclassfinder.vercel.app. After merge: code review fixes (units rule, reachable labs,
storage fallback, focus preview), the Google Form on Send feedback, and real 404s for unknown addresses (vercel.json rewrites only
app routes; dist/404.html otherwise).

Backlog (Ross, deferred for the prototype):
- Screen reader pass with VoiceOver (iPhone, Mac) and NVDA: the checklist under "Task 9: Accessibility pass" above.
- Classmate testing with real tasks once people have used it.
