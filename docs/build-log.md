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
