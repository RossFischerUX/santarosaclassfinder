# SRJC class search: product spec

Dec 9, 2026 · @Ross

A free, unofficial site where any Santa Rosa Junior College student can find which classes are offered, when and where they meet, and what they cover, in under a minute on a phone.

## Problem and goals

The official schedule is hard to use. Students struggle to answer basic questions: what is offered this term, when does it meet, is it online, and what is the class actually about. SRJC moved to Ellucian Banner and the Bear Cub Hub portal in April 2026. The new class search still asks students to know subjects and course numbers up front, and its own quick guide tells students to zoom out if the search button is not visible.

**Goals for v1**

- A student finds a class that fits their schedule in under 60 seconds, starting from a time or a need rather than a course number.
- Every section shows meeting days, times, location or delivery mode, instructor, units and seat status in one readable row.
- Every course explains what it covers and what it counts toward, in plain language.
- Works well on a phone and meets WCAG 2.2 AA.
- Costs close to nothing to run, and data is never more than a day stale (target: a few hours).

**How we will know it works**

- In task tests with 5 to 8 students, most finish the top tasks without help, faster than on the official search.
- Students come back each term and share it with classmates.
- Open question: what light, privacy-respecting analytics to use, if any.

## Users and top tasks

The main user is a current or incoming SRJC student planning next term, usually on a phone, often juggling work and family. The ranking below comes from firsthand experience as a current SRJC student and complaints heard from classmates. Testing the demo with students will confirm it.

| User | What they bring | What they need most |
| --- | --- | --- |
| Working student | Fixed work hours | Classes that fit evenings, weekends or online |
| Transfer student | A list of requirements to finish | Sections that satisfy a GE or transfer area |
| New or returning student | Little knowledge of SRJC terms | Plain-language course descriptions, where to start |
| Lifelong learner | Interest in one subject | Browse by topic, noncredit and community classes |
| Counselor (secondary) | Advising appointments | Quick lookups to share with students |

**Top tasks, in hypothesized order**

1. Find classes that fit my available days and times.
2. Find sections of a specific course and compare them (time, instructor, campus, online or in person).
3. Find classes that meet a GE or transfer requirement.
4. Understand what a course covers and whether I meet its prerequisites.
5. See whether a section is open, full or waitlisted.
6. Lay out a few picks on a weekly view to check for conflicts.
7. Share a class or a shortlist with someone (a counselor, a friend).

## Non-goals for v1

The site helps students find and understand classes; registering stays in Bear Cub Hub.

- No registration, adding, dropping or waitlisting. Every section links to Bear Cub Hub to act.
- No student login and no personal data. A shortlist lives only in the student's own browser.
- No degree audit or personalized education plan. Counselors and the official tools own that.
- No claim to be official. No SRJC logo; a clear "unofficial" note on every page.
- No real-time seat counts guaranteed. Every page shows when the data was last updated.

## Data sources and constraints

The data is reachable without a login. SRJC's "Schedule of Classes" link opens Ellucian Banner 9 Self-Service, hosted by Ellucian. Its class search returns structured JSON to any visitor. Checked on 2026-12-09.

**What a spike call returned**

| Source | What it gives | Checked |
| --- | --- | --- |
| `classSearch/getTerms` | Term codes and names, e.g. 202730 = Spring 2027, 202670 = Fall 2026 | Yes |
| `searchResults/searchResults` | One record per section: CRN, subject, course number, title, units, campus, instructional method, instructors, enrollment, seats, waitlist, meeting days, times, dates, building and room | Yes. Spring 2027 has 2,316 sections |
| Section attributes (in the same record) | GE and transfer areas (Cal-GETC, IGETC, CSU, AA/AS), "Transferable to UC/CSU", C-ID numbers, Zero or Low Textbook Cost | Yes |
| `searchResults/getCourseDescription` | Course description text | Yes |
| `searchResults/getSectionPrerequisites` | Prerequisite text | Yes |
| Catalog and course outlines (santarosa.edu sites) | Full course outlines on SRJC's older SRweb portal, linked from department pages: catalog description, learning outcomes, topics, assignments, grading, textbooks, GE and transfer | Partly: one outline read |

**What this means for the product**

- Filters by GE area, transferability and Zero Textbook Cost are possible from day one. This is a strong differentiator.
- Many sections have no meeting time: 45 of the first 100 English sections are fully online. The UI needs a clear "online, no set time" state, not a blank.
- SRJC is moving to California common course numbers (English 1A now shows as ENGLC1000). Search should match old and new numbers.
- Seat counts change constantly. Show the last-updated time and send students to Bear Cub Hub for live status.

**Constraints and etiquette**

- The search is session-based: set the term, then page through results. A full term is about 24 requests of 100 sections.
- Descriptions and prerequisites take one call per course. Fetch them once per term and cache.
- robots.txt is not served on the Banner host (it returned 503), so there is no published rule either way. Fetch a few times a day at most, slowly, with a contact address in the user agent.
- Ask SRJC IT or Enrollment Services before launch. Their blessing removes the main risk: being blocked or asked to stop.

**Course outlines**

- Outlines live at `portal.santarosa.edu/SRweb/SR_CourseOutlines.aspx?CVID={id}&Semester={code}`, on SRJC's pre-Banner system.
- The outline's description is the same text Banner returns. The outline adds what Banner lacks: learning outcomes, topics, assignments, how grades are earned and representative textbooks.
- Risks: department pages link to specific older versions (2015 to 2019 in the Natural Resources example), there is no known map from a Banner course to a CVID, and SRweb may be retired after the Banner move.
- Plan: v1 uses Banner's description. A later version adds a "What you'll learn" panel from outlines once a reliable source is found.

**Data pipeline status (2026-12-09)**

The fetch script is written and tested, and the normalizer was run against all of Spring 2027.

| Measure | Spring 2027 |
| --- | --- |
| Sections / courses / subjects | 2,316 / 985 / 117 |
| In person / online / hybrid / HyFlex sections | 1,295 / 665 / 303 / 53 |
| Online parts that are live (set times) / self-paced / mixed | 192 / 717 / 26 |
| Open / waitlist / full sections | 1,858 / 407 / 51 |
| Zero / low textbook cost sections | 403 / 25 |
| Sections taught in Spanish | 45 |
| Noncredit courses (0 units) | 70 |
| Term file size, raw / gzip | 2.0 MB / 112 KB |

- Noncredit classes come through Banner (Adult Ed, ESL, Lifelong Learning and others), so the noncredit toggle can work from day one.
- "Taught in Spanish" is a section tag: a useful filter, and relevant to the later Spanish version.
- A full term took 77 seconds to fetch on a home connection. Course details are fetched once and cached.
- Confirmed end to end on 2026-12-09: a local run wrote 985 courses and 2,316 sections, matching Banner's count. Next: first GitHub Actions run.

## Core flows and information architecture

The site has four screens. All three ways in land on the same results list, so filters work the same however a student starts.

&#91;embedded content: core flow · 3 entry points, 4 screens\]

Students can also open a section or course from the results list and add it to the shortlist. Registration always happens in Bear Cub Hub; the site hands over the CRN and a link. Noncredit and community education classes show by default, with one toggle to hide them.

## UX principles

Every screen should answer "can I take this class, and when?" without the student knowing SRJC's internal codes.

1. **Start from the student's question, not the catalog's structure.** Lead with time, format and need. Subject and course number are one way in, not the only one.
2. **Plain language first, official terms second.** "Online, no set meeting time" before "Exclusively Online"; "Counts for Cal-GETC Area 1A (English composition)" before "Cal-GETC Area 1A".
3. **One section, one scannable row.** Days, time, format, campus, instructor, units and seat status in a fixed order every time.
4. **Filters are visible, reversible and counted.** Show active filters as chips and the result count as it changes. Never return an empty page without saying which filter to loosen.
5. **Mobile-first.** Design at 375 px wide, then widen. Filters open in a sheet on phones and sit in a side rail on desktop.
6. **Accessible by default.** WCAG 2.2 AA, full keyboard use, status never shown by color alone, readable at 200% zoom.
7. **English and Spanish.** Plan for translation from the start: no text baked into images, room for longer strings.
8. **Honest about freshness.** "Updated 2 hours ago" on every result list. A clear path to Bear Cub Hub to register.
9. **Fast.** Results update as filters change, with no page reloads.

## Technical approach

A scheduled script turns Banner's data into static JSON files, and a static site searches them in the browser. There is no server or database to run.

1. **Fetch.** A scheduled job (GitHub Actions, a few times a day) pages through each open term's sections and fetches course descriptions and prerequisites once per term.
2. **Normalize.** Clean and reshape the data: one record per course with its sections nested, plain-language labels for methods and GE areas, old and new course numbers linked, "no set time" made explicit.
3. **Publish.** Write one compact JSON file per term, plus a last-updated timestamp, and commit it so every change is versioned.
4. **Search in the browser.** The site loads one term (about 2,300 sections, likely under 1 MB compressed) and filters and searches locally with MiniSearch or similar. Results are instant.
5. **Host.** A Vite + React app (decided 2026-12-10: the site is almost all in-browser interaction) on Vercel's free tier, already in use for Aproplant.com. Each data commit triggers a rebuild.

**Working setup**

- Design: Claude Design System and Design canvas for exploration; hand off to code once a direction wins.
- Build: Claude Code, with a CLAUDE.md that points to this spec and the decision log.
- Shortlists live in the browser's local storage. No accounts and no server-side storage. Share links carry the term and CRNs after a `#` (for example `/shortlist#term=202730&crns=31812,30455`), which browsers never send to the server, so CRNs stay out of Vercel's logs. Analytics, if any, must ignore that part of the URL.

## Glossary

The site's job includes translating these terms; the plain-language column is draft UI copy.

| Term | Plain language | Where it appears |
| --- | --- | --- |
| CRN | The 5-digit number you use to register for one specific section | Every section |
| Section | One offering of a course: a set time, place and instructor | Results |
| Units | Credit hours; roughly hours per week in class | Every course |
| Exclusively Online | Fully online, usually no set meeting time | Format filter |
| Hybrid | Part online, part on campus | Format filter |
| Classroom/Lab (Face to Face) | In person on campus | Format filter |
| Waitlist | A queue for a full section; seats are offered in order | Seat status |
| Cal-GETC | The general education pattern for transferring to UC or CSU | GE filter |
| IGETC, CSU GE | Older transfer GE patterns, still listed on sections | GE filter |
| AA/AS Area | General education area for an SRJC associate degree | GE filter |
| C-ID | A statewide number showing the course matches at other colleges | Course detail |
| ZTC / LTC | Zero or low textbook cost | Cost filter |
| Common course number (e.g. ENGL C1000) | California's new statewide course numbers, replacing local numbers like ENGL 1A | Search |
| Part of term | Whether a class runs the full semester or a shorter block | Dates |

## Research: search and filter patterns

One screen: a free-text search box, a Filters button that opens every filter (days and times included), and removable chips showing what is applied. This matches the strongest findings from Baymard Institute, Nielsen Norman Group and published class-search redesigns (spike done 2026-12-09).

**What the research says**

| Finding | Source |
| --- | --- |
| On phones, filters belong in their own layer (full screen or bottom sheet) opened by a clearly labeled button that stays visible while scrolling. | [Baymard](https://baymard.com/blog/ecommerce-filter-ui) |
| On phones, apply filters with a deliberate action, not live refreshes behind the sheet. The button shows the result count as selections change ("Show 214 classes"). | [Baymard](https://baymard.com/blog/ecommerce-filter-ui), [NN/g](https://www.nngroup.com/articles/applying-filters/) |
| Live (interactive) filtering suits exploring and fast sites; batch suits slow sites and mobile. Never jump the page to the top while someone is still choosing. | [NN/g](https://www.nngroup.com/articles/applying-filters/) |
| Always show applied filters as removable chips above the results, with Clear all. About 20% of sites fail to. | [Baymard](https://baymard.com/blog/ecommerce-filter-ui) |
| Show a count beside each option, e.g. "Online (665)". Baymard calls this one of the highest-impact improvements. | [Baymard](https://baymard.com/blog/ecommerce-filter-ui) |
| Allow several options within a group (checkboxes): OR within a group, AND across groups. | [Baymard](https://baymard.com/blog/ecommerce-filter-ui) |
| Keep the 5–10 most useful groups; open the important ones, collapse the rest. | [Baymard](https://baymard.com/blog/ecommerce-filter-ui) |
| Keep filters in the URL so Back and shared links restore them. | [Baymard](https://baymard.com/blog/ecommerce-filter-ui) |
| Never dead-end on zero results; suggest which filter to remove. Nearly half of sites fail at this. | [Baymard](https://baymard.com/research-articles/no-results-page) |
| Group start times into morning, afternoon and evening rather than listing every start time; order filters by what students say they use. | [Texas Law](https://law.utexas.edu/ux-case-studies/modern-filter-panel) |
| Students mostly use course code, number and days/times; rarely room or description fields. | [Lou's List redesign](https://medium.com/joinforge/course-registration-made-simple-lous-list-ux-redesign-646bf15975d6) |

**What this means for Class Finder**

- One results screen replaces the three entry points. Search and filters always act on the same list.
- **Search box:** matches course code (old and new numbers), title, subject, instructor and description words. Commas separate topics and results match any topic (OR), like Banner's search; words within one topic must all match ("us history"). Each topic shows as a removable chip in the box. Cards say which topic they matched; title and subject matches rank above description matches.
- **Filters button:** sticky, shows how many filters are on. Opens a full-screen sheet on phones, a side panel on desktop.
- **Sheet order:** Days and times (open by default), Open seats only, Format (open by default: In person, Hybrid, Online live, Online self-paced, HyFlex, Times arranged with instructor, all checked), Counts for (GE and transfer, collapsed), Campus, Units, then More: Zero textbook cost, Taught in Spanish, Include noncredit courses (checked by default). No start-date filter. See the v2 design rules for the final version.
- **Days and times:** day buttons plus Morning, Afternoon, Evening, with an optional custom range. Default meaning: "meets only on days and times I picked", so results fit the student's week. Days and times only filters classes that have meeting times. Classes with no set times (self-paced online, or arranged with the instructor) are kept or hidden by Format. Only while a day or time filter is on do they move to one box below the timed results: "Plus 115 classes with no set meeting times"; otherwise they mix into results normally.
- **Apply:** the sheet's button reads "Show 214 classes" and updates as choices change. On desktop, where search runs in the browser and is instant, filters apply live.
- **Chips** above results for every applied filter, plus Clear all. Each option shows its count. Filter state lives in the URL.
- **Zero results:** name the filter that removed the most classes and offer to remove it.
- **Controls:** the sheet uses checkboxes only (no switches), since nothing applies until "Show N classes". Collapsed groups show their active selection in the summary line ("Any Cal-GETC area · 131"). "Counts for" starts collapsed.
- **Shortlist:** a heart on each section saves it; a heart with a count badge in the header opens the shortlist. Course-level cards link to the course detail instead, since a shortlist holds sections with times.
- **Shortlist page:** week grid with time conflicts flagged in amber and named in a banner, a list of saved sections, no-set-time classes listed without a grid slot, a registration checklist and a Share link. Banner takes one CRN per box (with "+ Add Another CRN" for more), so the checklist numbers each CRN with its own Copy button that ticks it off, and repeats the steps: pick the term, open Enter CRNs, paste, Add to Summary, Submit. An unresolved time conflict is flagged above the list.
- **Course detail:** description, prerequisites and recommended preparation, every GE pattern, then sections split into "at set times" and "no set meeting times", with a checkbox to show only sections matching the student's filters.
- **No results:** says what didn't match in plain words, offers the one-change fixes that return classes with their counts, says which removals don't help, and offers Clear all.
- **Link into registration:** Bear Cub Hub has no per-section or prefilled-CRN link, and the URL doesn't change on the Enter CRNs tab. The deepest reliable link is registration term selection: `https://experience.elluciancloud.com/sjc155/page/all-accounts/Ellucian/Banner%20in%20Experience/BannerSearchCard/StudentRegistrationSsb%2Fssb%2Fterm%2FtermSelection%3Fmode%3Dregistration` (confirmed 2026-12-09; after sign-in). "Open registration" buttons use it. No browser extension or form filling inside Banner before SRJC agrees.

## Research: desktop panels, filter counts and schedule previews

Spike done 2026-12-10, before the desktop build.

| Finding | Source | What we do |
| --- | --- | --- |
| With two side panels, only one is expanded at a time. | [SAP Fiori side panel](https://www.sap.com/design-system/fiori-design-web/v1-136/ui-elements/side-panel/usage) | Below 1280 px, opening one panel closes the other. |
| A show/hide control is a button with aria-expanded and aria-controls; its arrow points the way that matches its state. | [W3C APG disclosure](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure) | Edge tabs are disclosure buttons; the arrow flips with the state. |
| Icon-only collapse controls get a tooltip for affordance. | [Workday Canvas side panel](https://canvas.workday.com/v8/components/containers/side-panel) | Tabs show "Hide filters" / "Show shortlist" on hover and focus. |
| Counts next to options are among the highest-impact filter improvements; live updating is the desktop norm, Apply buttons suit mobile. No guidance on counts for already-checked options. | [Baymard](https://baymard.com/blog/ecommerce-filter-ui) | Our own rule: unchecked options show "+N" (sections it would add), checked ones show how many are in your results, explained in one line. |
| Schedule tools preview a hovered section on the calendar, and preview a lecture with its lab together. | [Stellic](https://learn.stellic.com/schedule-your-semester/get-started-new) | Hover or focus previews on the rail's week; linked lecture and lab preview together. |
| Students' own tools color results by fit (conflicts, full, fits) and name the conflict. | [UC Davis Schedule Helper](https://chrome.google.com/webstore/detail/eaiohlimbkhifknljidephnpadioaiab) | Every overlapping section says what it overlaps, in text, at every width. |
| Planner wording made students think they were registering; tools state that adding doesn't reserve a seat. | [Texas Law](https://law.utexas.edu/ux-case-studies/schedule-planner), [UCSD Class Planner](https://classplanner.apps.ucsd.edu/) | The shortlist says "Saving doesn't register you or hold a seat." |
| Showing only results that fit your current schedule is a requested feature. | [Lou's List redesign](https://medium.com/joinforge/course-registration-made-simple-lous-list-ux-redesign-646bf15975d6) | Later: a "Fits my shortlist" filter. |

## Design rules after review (v2)

The design and accessibility reviews of 2026-12-09 led to these rules; the v2 row on the canvas shows them.

- **Words:** a *course* is what a student takes (ITAL 2); a *section* is one offering of it with its own CRN, days and times. Counts always say both: "16 courses · 16 sections". Never "class" in counts.
- **Cards:** every result card is a course, listing its matching sections (up to 3, each with a heart), then "See all N sections". Hearts save sections.
- **Open seats only:** off by default. Seat status is on every section; detail pages offer "Show 7 more sections (waitlisted or full)" in one tap.
- **Freshness:** "seats as of 2 h ago" sits under every count. Over 24 hours old: a banner tells students to check Bear Cub Hub.
- **Header:** the same on every screen, including detail and shortlist: "Class Finder · Unofficial community project", term, shortlist heart with count.
- **Old course numbers:** shown as "was ENGL 1A" for the 13 courses on SRJC's [course renumbering page](https://classes.santarosa.edu/upcoming-course-renumbering) (updated 2026-04-21); search matches both numbers.
- **Time of day:** a section fits a time only if every weekly meeting starts and ends inside it; picked times combine. Evening is "5 PM or later". Each option shows how many sections it would add.
- **Format** includes "Times arranged with instructor" as its own option. The no-set-times box says "fit your schedule" only for self-paced online sections.
- **Meetings:** one line per weekly pattern, each with its kind (Class, Lab). One-day meetings (field trips, exams) are listed by date, never as a weekly day, and don't count against day filters. Weekday runs collapse to "Mon–Fri". Missing rooms show "room TBA".
- **Instructors:** Banner shows "Instructor not available" per meeting when a meeting has no instructor (e.g. NRM 84 field trips, CRN 31812). The site shows the section's instructors once; if none, "Staff".
- **Linked lecture and lab:** shown as a labeled pair; saving one saves both; both CRNs go in the checklist.
- **Conflicts** compare dates as well as days and times, so two 8-week sections in the same slot don't conflict.
- **CRNs** are tappable with a copy icon; no separate buttons in results.
- **Selected day and time tiles** stay filled without check marks; in Windows high contrast mode they gain a thicker border so the state survives.
- **Filter sheet** footer is sticky: "Show 77 courses · 131 sections" is always visible. ✕ closes without applying.
- **Filter order:** Days & times, Open seats only, Format, then collapsed Counts for, Campus, Units, then More. No start-date filter: dates show on every section that isn't full term. Every option shows a number, 0 included.
- **Footer on every page:** "Class Finder is an unofficial community project", not made or endorsed by SRJC, data source and last update, then About, Send feedback, Privacy, Accessibility, Register in Bear Cub Hub, and SRJC Schedule of Classes.
- **Shortlist privacy:** the shortlist is saved only in this browser, and the shortlist page says so: "Saved in this browser. Send yourself the link to open it on another device." Share links put the CRNs after a `#`. A shared list opens with "Add to mine" and "Just view" buttons and never overwrites the recipient's own list unless they choose to. The shortlist page keeps its address in step with the list (history.replaceState), so copying the address bar shares it the same way as the Share button. The Privacy page says it plainly: "Your shortlist is saved only in this browser. If you share it, the CRNs travel inside the link, and anyone with the link can see them."
- **Layout by width (decided 2026-12-10):** under 900 px is the phone layout (filters in a sheet on phones and a side drawer on tablets, applied with "Show N"; content max 680 px, centered; shortlist is its own page). From 900 px: a filter panel on the left that applies live, results in the middle, and a shortlist rail on the right that updates live as sections are saved, flags conflicts, and previews a hovered or keyboard-focused section on its week. Each panel collapses to a narrow strip (one button with an outward chevron, so it reads as a drawer, not a link) and the browser remembers the choice. On desktop, Clear all appears only beside the applied-filter chips, not in the panel too. 900–1279 px: the rail starts collapsed; 1280 px and up: both start open.
- **Desktop panel details:** both panels are capped at the window height and scroll inside themselves. The rail's week fits the saved sections (earliest start to latest end, whole hours, at least 4 hours; weekend columns only when needed); with many saved, its list scrolls while the grid and "Open shortlist" stay visible. Tabbing to a section's heart shows the same preview as hovering its row. On desktop the header heart opens the rail (or focuses it); it goes to the shortlist page only under 900 px. Saving while the rail is collapsed pulses the strip once and shows the save confirmation next to it. An empty rail says "Nothing saved yet" with a one-line how-to.
- **Desktop review rules (2026-12-10):** below 1280 px only one side panel is open at a time. Every section that overlaps a saved one says so in text at every width ("Would overlap … (saved)" for unsaved ones). The rail preview never replaces the conflict banner, stretches the grid after the hover delay, is hidden from screen readers and off on touch screens. Filter counts: "+N" on unchecked options in add-up groups, a plain number on checked ones and on narrowing checkboxes, explained under "Filters". Rail rows show full times and name overlaps; cancelled sections lose their copy button. Course detail keeps the student's filters by default. No-results suggestions name the filter they change. One polite live region for counts, saves and copies; defined focus targets when a control disappears; the save confirmation never covers the results; white focus rings on dark surfaces (new `focus-on-dark` token). Full list in design/README.md.
- **Saving on phones:** a confirmation says "Saved. 4 sections in your shortlist" or names the overlap, with a View link. It is announced to screen readers and stays until the next tap or scroll, never on a timer.
- **Conflicts in results:** a section that overlaps a saved one says "Time conflict with MATH 25 (saved)" at every width.
- **Missing descriptions:** when Banner didn't return a course's description, the detail page says so and links to SRJC's Schedule of Classes; the next update retries.

## Edge cases from the real data

Every case below occurs in Spring 2027 (refreshed 2026-12-09); each row is the rule the code follows.

| Case | How often | Rule |
| --- | --- | --- |
| Long course titles, up to 64 characters (e.g. BAD 103) | Many | Wrap to at most 2 lines on cards, full title on detail; never truncate the course code |
| HTML entities in titles ("\&amp;") | Several | Decode in the data script |
| Two or more different meeting patterns in one section | 454 sections; 24 have 4+ | One line per pattern on cards (max 2, then "+2 more times"); all on detail; time filters check every pattern |
| Weekend meetings | 68 sections | Sat and Sun day buttons exist; grid widens to 7 days only when the shortlist needs it |
| Not full term (late start, short term) | 849 sections | Always show dates when not full term: "Starts Feb 8" or "Mar 29 – May 21 (8 weeks)" |
| No instructor listed | 50 sections | Show "Staff" |
| Linked lecture + lab (CHEM 3B, 12B) | 10 sections | Show as a pair; saving one saves both; units on the lecture |
| Variable units (e.g. 0.5–3) | 77 courses | Show the range; the units filter matches any overlap |
| Waitlist full as well as class | 53 sections | "Full" badge, "waitlist full" in the detail line |
| Waitlist open | 410 sections | "Waitlist · N waiting" |
| Many sections of one course | ENGL C1000 has 49 | Cards show matching sections only, "See all 49" opens detail |
| No set meeting time: self-paced online or arranged | 346 self-paced, 262 arranged (open) | See Days and times rule; arranged ones say "Times arranged with the instructor" |
| Description field bundles several texts | Most CCN courses | Split into description, SRJC notes, recommended preparation, section notes |
| Prerequisite field says none in a sentence | Many | Show "None" |
| New statewide course numbers | ENGL, COMM, PSYC, POLS, STAT, HIST and more | Show the C number (ENGL C1000); search matches old and new |
| 14 campuses and sites | — | Campus filter lists all, largest first |

## Motion

Motion is minimal and functional; with "reduce motion" on, all of it is replaced by instant changes.

- Filter sheet slides up in about 200 ms and down on close; focus moves into it and returns to the Filters button.
- Applying filters cross-fades the results; the scroll position never jumps while the student is still choosing.
- Saving a heart gives a short pop and updates the header count.
- Copying a CRN changes its button to "✓ Copied" for the rest of the visit; screen readers hear "Copied 31855".
- Desktop panels open and close by animating their width over 200 ms (ease-out) while their contents fade over 120 ms; results reflow smoothly. Focus moves to the panel heading on open and back to the strip on close. Collapsed strips nudge their chevron 2 px outward on hover. The phone save confirmation rises 16 px and fades in over 200 ms, and fades out over 150 ms on the next tap or scroll; it is never timed and never moves focus. The rail's hover preview fades in over 100 ms after a 150 ms hover delay; keyboard focus shows it at once. A newly saved section's block fades onto the rail's week over 150 ms.
- No looping or decorative animation.

## Open questions and decision log

**Open questions**

- [ ] Which tasks matter most to students? Test the demo with classmates first.
- [ ] Are fee-based community education classes in Banner at all? (Noncredit classes are.)
- [ ] How do linked sections (lecture plus lab) appear in the data, and how should they display?
- [ ] How can a Banner course be matched to its SRweb course outline, and will SRweb stay online?
- [ ] Site name and domain. Must not read as official. 2026-12-10: launch on a free vercel.app address; santarosaclassfinder.com is the preferred domain once there's demand. Repo: github.com/RossFischerUX/santarosaclassfinder.
- [ ] Analytics: none, or a privacy-respecting option such as Plausible?
- [x] Classes with arranged times (180 in-person and 82 hybrid open sections in Spring 2027): no filter of their own. Cards say "Times arranged with the instructor"; when a day or time filter is on, they join the "no set meeting times" group below the timed results, with self-paced online classes.

**Decisions**

| Date | Decision | Why |
| --- | --- | --- |
| 2026-12-09 | One unified results screen: search box, Filters button, applied-filter chips | Research spike; one place to search and narrow |
| 2026-12-09 | Palette drawn from SRJC's published brand colors, darkened where needed for contrast; no SRJC logo, seal or mascot | Feels familiar to students; "Unofficial" label keeps it distinct |
| 2026-12-09 | Data comes from Banner Self-Service's public class search JSON | Public, structured, complete; spike confirmed it |
| 2026-12-09 | Static site with search in the browser; no backend | Free to host, fast, nothing to maintain |
| 2026-12-09 | Host on Vercel's free tier | Already used for Aproplant.com; one less account and workflow to learn |
| 2026-12-09 | Build a working demo before asking SRJC for permission | A demo makes the case better than a proposal |
| 2026-12-09 | Build before formal student research; test the demo with students | Founder is a current SRJC student and knows the pain points firsthand |
| 2026-12-09 | Noncredit and community education shown by default, with a toggle to hide | Keeps the full offering visible; one tap for credit-only students |
| 2026-12-09 | v1 uses Banner course descriptions; outline details come later | Banner's description is reliable; outline sourcing is still uncertain |
| 2026-12-09 | Spanish translation after launch | Keeps v1 small; the UI is still built ready for translation |
| 2026-12-09 | No registration, login or degree audit in v1 | Keeps scope small and avoids student data |
| 2026-12-09 | Clearly unofficial; links to Bear Cub Hub to register | Avoids confusion and keeps trust |

## Roadmap

The data spike is done; next is design, then a working demo on real data. Student testing and the approach to SRJC come after the demo. No dates are set yet.

&#91;embedded content: roadmap · 5 phases, 4 gates, not to scale\]

The spec gets revised after each phase. Findings from student tests feed back into design before launch.

## Build plan for Claude Code

One task per session, in this order. Each ends with tests passing and a deploy preview on Vercel.

1. **Data script fixes:** display course numbers with the C prefix, add old numbers from the renumbering page, separate one-day meetings from weekly ones, merge duplicate meetings, split the description field, "None" for empty prerequisites, "Staff" for missing instructors, decode HTML entities, flag arranged-times sections, skip terms that have already ended, and correct the Pacific times in the workflow's cron comment.
2. **Site skeleton:** Vite + React, design tokens from the design system, header, Vercel project, load one term's JSON.
3. **Search:** MiniSearch index over code (old and new), title, subject, instructor, description; comma topics as chips; match labels; ranking.
4. **Results and filter sheet:** all filter groups with counts, chips, Clear all, Show N button, URL state, no-set-times box.
5. **Course detail.**
6. **Shortlist:** hearts, local storage, week grid with conflicts, text list equivalent, registration checklist, share link.
7. **No results and other states:** loading, error, stale data, empty shortlist.
8. **Desktop layout:** filter panel applied live, live shortlist rail with hover preview, both collapsible (see design/screens/desktop-\*).
9. **Accessibility pass:** axe in CI, keyboard and screen reader test.
10. **Test with classmates**, then fix.
