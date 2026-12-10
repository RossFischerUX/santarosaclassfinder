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
