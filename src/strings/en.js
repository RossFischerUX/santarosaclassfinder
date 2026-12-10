// Every piece of UI text lives here so a Spanish file (es.js) can be added later with the same keys.
// Functions take numbers or pre-formatted parts and return whole phrases, so word order can change
// per language.

const nf = new Intl.NumberFormat('en-US');
const n = (x) => nf.format(x);
const plural = (x, one, many) => (x === 1 ? one : many);
// ["ENGL C1000", "MATH 25"] -> "ENGL C1000 and MATH 25"
const listAnd = (items) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`);

// Ross's Google Form for feedback (the Send feedback page).
const FEEDBACK_FORM = 'https://forms.gle/eJCN5rT8fNH7oSB26';

const BEAR_CUB_HUB_REGISTER =
  'https://experience.elluciancloud.com/sjc155/page/all-accounts/Ellucian/Banner%20in%20Experience/BannerSearchCard/StudentRegistrationSsb%2Fssb%2Fterm%2FtermSelection%3Fmode%3Dregistration';

function updatedPhrase({ when, weekday, date, time }) {
  if (when === 'today') return `today at ${time}`;
  if (when === 'yesterday') return `yesterday at ${time}`;
  if (when === 'weekday') return `${weekday} at ${time}`;
  return `${date} at ${time}`;
}

const en = {
  locale: 'en-US',
  lang: 'en',

  siteName: 'Class Finder',
  unofficialLine: 'Unofficial community project',
  skip: {
    main: 'Skip to main content',
    search: 'Skip to search',
    results: 'Skip to results',
    shortlist: 'Skip to schedule',
    register: 'Skip to registration checklist',
  },

  links: {
    bearCubHubRegister: BEAR_CUB_HUB_REGISTER,
    scheduleOfClasses: 'https://classes.santarosa.edu/',
  },

  header: {
    // Visually hidden after the visible name and unofficial line (WCAG 2.5.3: the name starts with the visible text).
    homeSuffix: ', home',
    termLabel: 'Term',
    shortlistLabel: (count) => `Schedule, ${n(count)} ${plural(count, 'section', 'sections')}`,
    // Desktop: the heart opens the shortlist rail (or moves focus to it).
  },

  // Desktop side panels (900 px and up): the filter panel and the shortlist rail, and their edge tabs.
  panels: {
    hideFilters: 'Hide filters',
    showFilters: 'Show filters',
    showFiltersLabel: (on) => (on ? `Show filters, ${n(on)} on` : 'Show filters'),
    hideShortlist: 'Hide schedule',
    showShortlist: 'Show schedule',
    showShortlistLabel: (count, conflicts) =>
      `Show schedule, ${n(count)} ${plural(count, 'section', 'sections')}${conflicts ? `, ${n(conflicts)} time ${plural(conflicts, 'conflict', 'conflicts')}` : ''}`,
    filtersLabel: 'Filters',
    suggested: 'Suggested change',
  },

  rail: {
    title: 'Your schedule',
    summary: (termName, sections, units) =>
      [termName, `${n(sections)} ${plural(sections, 'section', 'sections')}`, units].filter(Boolean).join(' · '),
    conflictStrong: 'Time conflict:',
    conflictText: (a, b, phrases) => `${a} and ${b} overlap ${phrases.join('; ')}.`,
    notOnGrid: (codes) =>
      codes.length === 1
        ? `${codes[0]} has no set meeting times, so it isn’t on the grid.`
        : `${listAnd(codes)} have no set meeting times, so they aren’t on the grid.`,
    oneDayOnly: (codes) =>
      codes.length === 1
        ? `${codes[0]} meets only on single dates, so it isn’t on the grid.`
        : `${listAnd(codes)} meet only on single dates, so they aren’t on the grid.`,
    overlaps: (codes) => `Overlaps ${listAnd(codes)}`,
    previewStrong: (code, when) => `Preview: ${code}${when ? `, ${when}` : ''}.`,
    previewOverlap: (codes) => `Would overlap ${listAnd(codes)}.`,
    previewNoTimes: 'No set meeting times, so it won’t show on the week.',
    moreBelow: (count) => `${n(count)} more below`, // a down chevron follows (Icons.jsx)
    open: 'Open schedule and register',
    savedNote: 'Saved in this browser. Saving doesn’t register you or hold a seat.',
    emptyTitle: 'Nothing stashed yet',
    // The heart icon sits between the two parts; heartWord is what a screen reader hears for it.
    emptyBody: { before: 'Save a section with', heartWord: 'the heart', after: 'to see it on your week. Time conflicts show up here as you go.' },
    changed: (count) => `${n(count)} saved ${plural(count, 'section', 'sections')} changed:`,
    showShortlist: 'Show schedule',
  },

  footer: {
    navLabel: 'Site',
    lead: 'Class Finder is an unofficial community project.',
    notEndorsed: 'It is not made or endorsed by Santa Rosa Junior College.',
    dataSource: (parts) =>
      parts
        ? `Class data comes from SRJC’s public schedule and was last updated ${updatedPhrase(parts)}.`
        : 'Class data comes from SRJC’s public schedule.',
    about: 'About',
    feedback: 'Send feedback',
    privacy: 'Privacy',
    accessibility: 'Accessibility',
    register: 'Register in Bear Cub Hub',
    schedule: 'SRJC Schedule of Classes',
    externalHint: '(another site)',
    newTabHint: '(opens in a new tab)',
  },

  search: {
    label: 'Search courses',
    placeholder: 'Search courses: biology, art 1',
    placeholderMore: 'Add a topic',
    hint: 'Use commas for more than one topic.',
    topicsLabel: 'Search topics',
    removeTopic: (topic) => `Remove ${topic}`,
    removedTopic: (topic) => `Removed ${topic}`,
  },

  results: {
    heading: (termName) => `Classes, ${termName}`,
    searchHeading: (termName) => `Search results, ${termName}`,
    // "psychology 17 courses · sociology 6 · seats as of 2 h ago": the first topic says "courses".
    topicCounts: (items) =>
      items.map(({ topic, courses }, i) => (i === 0 ? `${topic} ${n(courses)} ${plural(courses, 'course', 'courses')}` : `${topic} ${n(courses)}`)).join(' · '),
    seatsAsOfLower: (parts) => {
      const s = en.results.seatsAsOf(parts);
      return s.charAt(0).toLowerCase() + s.slice(1);
    },
    matches: (topics) => `Matches ${topics.map((x) => `“${x}”`).join(' and ')}`,
    mentions: (topics) => `Mentions ${topics.map((x) => `“${x}”`).join(' and ')} in the description`,
    showMore: (count) => `Show ${n(count)} more ${plural(count, 'course', 'courses')}`,
    seeAll: (count) => `See all ${n(count)} sections`,
    seeAllLabel: (count, code) => `See all ${n(count)} sections of ${code}`,
    // "Counts for Cal-GETC 4 · Social and behavioral sciences" under a course title (the areas in bold).
    countsFor: 'Counts for',
    countsForJoin: ', ',
    was: (oldCode) => `was ${oldCode}`,
    moreTimesHint: 'see all on the course page',
    descriptionHeading: 'Also mention your topics in the description',
    descriptionList: (names, more) =>
      `${names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')}, and ${names[names.length - 1]}`}${more ? `, and ${n(more)} more` : ''}.`,
    descriptionShow: (count) => `Show ${n(count)} ${plural(count, 'course', 'courses')}`,
    courseName: (code, title, noncredit) => `${code} · ${title}${noncredit ? ' (noncredit)' : ''}`,
    noMatches: (topics) => `No courses match ${topics.map((x) => `“${x}”`).join(' or ')}.`,
    counts: ({ courses, sections }) =>
      `${n(courses)} ${plural(courses, 'course', 'courses')} · ${n(sections)} ${plural(sections, 'section', 'sections')}`,
    seatsAsOf: ({ unit, n: x }) => {
      if (unit === 'min') return `Seats as of ${x} min ago`;
      if (unit === 'h') return `Seats as of ${x} h ago`;
      return `Seats as of ${x} ${plural(x, 'day', 'days')} ago`;
    },
  },

  section: {
    save: (code, crn) => `Save ${code}, CRN ${crn}`,
    saveLab: (code, crn, lectureCrn) => `Save ${code} lab, CRN ${crn}, with its lecture, CRN ${lectureCrn}`,
    savePair: (code, crn, labCrn) => `Save ${code} lecture, CRN ${crn}, with its lab, CRN ${labCrn}`,
    lectureChoose: 'To save this lecture, save one of its labs.',
    lectureChooseHidden: 'To save this lecture, save one of its labs. They aren’t listed here.',
    lectureLabsLink: (n) => `See its ${n} labs`,
    lectureSaved: (labCrns) => `Saved with its lab (CRN ${labCrns.join(', ')})`,
    // Conflict lines on result and detail rows (the warning icon is shown, not read: the words carry it).
    conflictSaved: (codes) => `Time conflict with ${listAnd(codes)} (saved)`,
    wouldOverlap: (codes, days) => `Would overlap ${listAnd(codes)} (saved) on ${days}`,
    crn: (crn) => `CRN ${crn}`,
    crnWord: 'CRN', // the copy button shows the word, then the number
    copyPrefix: 'Copy ',
    copyFor: (code) => ` (${code})`,
    copied: 'Copied', // after a check icon
    copiedAnnounce: (crn) => `Copied CRN ${crn}`,
  },

  filters: {
    button: 'Filters',
    buttonCount: (count) => `, ${n(count)} on`,
    title: 'Filters',
    close: 'Close without applying',
    clearAll: 'Clear all',
    clearAllFilters: 'Clear all filters',
    countsHelp: '“+12” means a choice would add 12 sections; a plain number is how many are in your results now.',
    // Visible count and what a screen reader hears instead
    number: (x) => n(x),
    add: (x) => `+${n(x)}`,
    addSr: (x) => `adds ${n(x)} ${plural(x, 'section', 'sections')}`,
    countSr: (x) => `${n(x)} ${plural(x, 'section', 'sections')}`,
    show: (courses) => `Show ${n(courses)} ${plural(courses, 'course', 'courses')}`,
    showSub: (sections, timed) =>
      `${n(sections)} ${plural(sections, 'section', 'sections')}${timed == null ? '' : ` · ${n(timed)} at set times`}`,
    showNone: 'No sections match',
    appliedLabel: 'Applied filters',
    removeChip: 'Remove filter: ',
    selected: (labels, count) => `Selected: ${labels} · ${n(count)}`,
    anySummary: (parts) => parts.join(' · '),
    summaryPart: (label, count) => `${label} ${n(count)}`,

    dayTime: {
      heading: 'Days & times',
      intro: 'Shows sections that meet only at the days and times you pick.',
      days: 'Days',
      times: 'Times',
      dayNames: { M: 'Monday', T: 'Tuesday', W: 'Wednesday', R: 'Thursday', F: 'Friday', S: 'Saturday', U: 'Sunday' },
      tiles: {
        morning: { label: 'Morning', hint: 'before noon' },
        afternoon: { label: 'Afternoon', hint: 'noon–5 PM' },
        evening: { label: 'Evening', hint: '5 PM or later' },
      },
      exact: 'Set exact times instead',
      useTiles: 'Use morning, afternoon, evening instead',
      from: 'From',
      to: 'To',
      any: 'Any day and time',
      clock: (time, mer) => `${time} ${mer}`,
      rangeCount: (x) => `${n(x)} ${plural(x, 'section fits', 'sections fit')} these times`,
    },
    open: {
      label: 'Open seats only',
      hides: (x) => `Hides ${n(x)} waitlisted or full ${plural(x, 'section', 'sections')}`,
      wouldHide: (x) => `Would hide ${n(x)} waitlisted or full ${plural(x, 'section', 'sections')}`,
    },
    formatHeading: 'Format',
    allFormats: 'All formats',
    formats: {
      'in-person': { label: 'In person', hint: 'On campus at set times' },
      hybrid: { label: 'Hybrid', hint: 'Some class meetings, plus online work' },
      live: { label: 'Online, live', hint: 'Online at set times' },
      'self-paced': { label: 'Online, self-paced', hint: 'No set meeting times' },
      hyflex: { label: 'HyFlex', hint: 'Join in person or online, live' },
      arranged: { label: 'Times arranged with instructor', hint: 'Lab hours, internships, independent study' },
    },
    geHeading: 'Counts for',
    geGroups: { transfer: 'Transfer', 'cal-getc': 'Cal-GETC (UC and CSU general education)', other: 'Other general education patterns' },
    ge: {
      uc: 'Transfers to UC',
      csu: 'Transfers to CSU',
      'cal-getc': 'Any Cal-GETC area',
      igetc: 'Any IGETC area',
      'csu-ge': 'Any CSU GE area',
      'aa-as': 'Any SRJC associate degree (AA/AS) area',
      calGetcArea: (area, name) => (name ? `Cal-GETC ${area} · ${name}` : `Cal-GETC ${area}`),
    },
    campusHeading: 'Campus',
    unitsHeading: 'Units',
    unitsIntro: 'Courses with a range of units (like 0.5–3) show under every range they cover.',
    unitsRange: (a, b) => {
      if (a.key === 'lt1' && b.key === 'lt1') return 'Less than 1 unit';
      if (b.hi === Infinity) return a.key === 'lt1' ? 'Any units' : `${n(a.lo)} or more units`;
      const top = b.hi - 0.5;
      return a.key === 'lt1' ? `Up to ${n(top)} units` : `${n(a.lo)} to ${n(top)} units`;
    },
    unitsList: (labels) => labels.join(', '),
    moreHeading: 'More',
    zeroCost: 'Zero textbook cost',
    spanish: 'Taught in Spanish',
    noncredit: { label: 'Include noncredit courses', hint: 'Adult Ed, ESL, Lifelong Learning' },
    chips: {
      days: (names) => `Only ${names.join(', ')}`,
      times: { morning: 'Before noon', afternoon: 'Noon–5 PM', evening: '5 PM or later' },
      open: 'Open seats',
      formats: (names) => (names.length ? `Format: ${names.join(', ')}` : 'No formats'),
      formatsExcept: (names) => `No ${names.join(' or ')}`,
      formatShort: {
        'in-person': 'in-person',
        hybrid: 'hybrid',
        live: 'live online',
        'self-paced': 'self-paced online',
        hyflex: 'HyFlex',
        arranged: 'times arranged',
      },
      ge: (key, label) => (key === 'uc' || key === 'csu' ? label : `Counts for ${label.replace(/^Any /, '').replace(/ area$/, '')}`),
      zeroCost: 'Zero textbook cost',
      spanish: 'Taught in Spanish',
      noNoncredit: 'No noncredit courses',
    },
    noSetTimes: {
      heading: (x) => `Plus ${n(x)} ${plural(x, 'section', 'sections')} with no set meeting times`,
      selfPacedOnly: (courses) =>
        `Self-paced online sections in ${n(courses)} ${plural(courses, 'course', 'courses')}. They match your search and filters and fit your schedule.`,
      mixed: ({ selfPaced, arranged, other, courses }) => {
        const parts = [];
        if (selfPaced) parts.push(`${n(selfPaced)} self-paced online`);
        if (arranged) parts.push(`${n(arranged)} with times arranged with the instructor`);
        if (other) parts.push(`${n(other)} with only one-day meetings or times not set yet`);
        const list = parts.length < 2 ? parts.join('') : `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;
        const fit = selfPaced ? ' Self-paced ones fit your schedule; check each other section’s times on its card.' : '';
        return `${list}, in ${n(courses)} ${plural(courses, 'course', 'courses')}. They match your search and filters.${fit}`;
      },
      show: (x) => `Show ${n(x)} ${plural(x, 'section', 'sections')} with no set times`,
      hide: 'Hide sections with no set times',
      listHeading: 'Sections with no set meeting times',
    },
    noResults: 'No sections match your filters.',
  },

  // No results (noresults.png; src/lib/noResults.js)
  noResults: {
    headingAll: 'No sections match all of these',
    headingOne: 'No sections match this',
    tryOne: 'Try one change:',
    noSingleFix: 'No single change brings sections back. Clear the filters to start over.',
    // "Photography courses" / "Courses matching “art” or “music”"
    subject: (topics) =>
      topics.length === 1
        ? `${topics[0].charAt(0).toUpperCase()}${topics[0].slice(1)} courses`
        : `Courses matching ${topics.map((x) => `“${x}”`).join(' or ')}`,
    groupNames: {
      daytime: 'Days & times',
      open: 'Open seats only',
      formats: 'Format',
      ge: 'Counts for',
      campuses: 'Campus',
      units: 'Units',
      more: 'More',
    },
    when: {
      plural: { morning: 'mornings', afternoon: 'afternoons', evening: 'evenings' },
      single: { morning: 'morning', afternoon: 'afternoon', evening: 'evening' },
      // ("Tue & Thu", ["evening"]) -> "Tue & Thu evenings"; (null, ["evening"]) -> "evenings";
      // ("Tue & Thu", []) -> "a Tue & Thu week"
      tiles: (days, times) => {
        const w = en.noResults.when;
        if (!times.length) return `a ${days} week`;
        const list = times.map((k) => w.plural[k]).join(' or ');
        return days ? `${days} ${list}` : list;
      },
      range: (days, range) => (days ? `${days}, ${range}` : range),
    },
    // What didn't match. subject is "Photography courses" or null (no search).
    why: {
      daytime: (s, when) => (s ? `${s} don’t fit ${when} this term.` : `No sections fit ${when} this term.`),
      open: (s) => (s ? `${s} are all full or waitlisted right now.` : 'Every section is full or waitlisted right now.'),
      formats: (s, names) => (s ? `${s} aren’t offered as ${names.join(', ')}.` : `No sections are offered as ${names.join(', ')}.`),
      ge: (s, names) => (s ? `${s} don’t count for ${names.join(' or ')}.` : `No sections count for ${names.join(' or ')}.`),
      campuses: (s, names) => (s ? `${s} aren’t offered at ${names.join(' or ')}.` : `No sections at ${names.join(' or ')}.`),
      units: (s, label) => (s ? `${s} aren’t ${label}.` : `No sections are ${label}.`),
      zeroCost: (s) => (s ? `${s} don’t have zero textbook cost.` : 'No sections have zero textbook cost.'),
      spanish: (s) => (s ? `${s} aren’t taught in Spanish.` : 'No sections are taught in Spanish.'),
      noncredit: (s) => (s ? `${s} are all noncredit.` : 'Every section is noncredit.'),
    },
    together: (topics, total, name, removed) =>
      `${topics ? `There ${plural(total, 'is', 'are')} ${n(total)} ${topics.map((x) => `“${x}”`).join(' or ')} ${plural(total, 'section', 'sections')}, but none fit` : 'No section fits'} all your filters together. “${name}” rules out the most: ${n(removed)} of ${n(total)} sections.`,
    // Suggestions: each names the filter it changes (design/README.md "No results").
    remove: (label, group) => `Remove “${label}”${group && !label.startsWith(group) ? ` (${group})` : ''}`,
    removeAll: (labels, group) => `Remove ${listAnd(labels.map((x) => `“${x}”`))}${group ? ` (${group})` : ''}`,
    include: (format) =>
      `${{
        'in-person': 'Include in-person sections',
        hybrid: 'Include hybrid',
        live: 'Include live online',
        'self-paced': 'Include self-paced online',
        hyflex: 'Include HyFlex',
        arranged: 'Include times arranged with instructor',
      }[format]} (Format)`,
    allFormats: 'Allow every format (Format)',
    searchAll: (topics) => `Search all courses, not just ${topics.map((x) => `“${x}”`).join(' or ')}`,
    searchAllDetail: 'Keeps your filters',
    searchWord: (word) => `Search for “${word}” instead`,
    fitsSchedule: 'No set times, so they fit your schedule',
    preview: (codes, more) => `${codes.join(', ')}${more ? `, and ${n(more)} more` : ''}`,
    courses: (x) => `${n(x)} ${plural(x, 'course', 'courses')}`,
    sections: (x) => `${n(x)} ${plural(x, 'section', 'sections')}`,
    // The button's name is its visible text in reading order (WCAG 2.5.3), with hidden full stops between the
    // parts: "Remove “5 PM or later” (Days & times). ART 19, …. 3 courses, 3 sections"
    fixSep: '. ',
    noHelp: (labels) => `Removing ${labels.map((x) => `“${x}”`).join(' or ')} alone still shows nothing.`,
    clearAll: 'Clear all filters',
    clearKeeps: (topics) => `Keeps your search: ${topics.map((x) => `“${x}”`).join(', ')}.`,
    // A search that matched nothing at all
    searchHeading: (topics) => `No courses match ${topics.map((x) => `“${x}”`).join(' or ')}`,
    searchHint: 'Check the spelling, or search by subject (like “art” or “biology”) or course number (like “ENGL C1000”).',
    wordsPrompt: 'Or search for one of your words:',
    clearSearch: 'Clear search',
    clearSearchAndFilters: 'Clear search and filters',
  },

  sort: {
    label: 'Sort by',
    options: { best: 'Best match', code: 'Course number', time: 'Start time', seats: 'Most open seats' },
  },

  course: {
    title: (code, title) => `${code}: ${title}`,
    was: (oldCode) => `Was ${oldCode}`,
    backNav: 'Back',
    backLabel: 'Back to results',
    notFoundTitle: 'Course not found',
    notFound: (code, termName) =>
      termName ? `${code} isn’t in the ${termName} schedule. It may not be offered this term, or the address may have a typo.` : `${code} isn’t in this term’s schedule.`,
    // What it counts for: older patterns in plain words, then the codes.
    alsoCounts: (parts) =>
      `${parts.length ? 'Also counts for ' : ''}${parts.length < 2 ? parts.join('') : `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`}.`,
    countsFor: 'Counts for',
    patterns: {
      igetc: (areas) => `the older UC and CSU transfer pattern (IGETC ${areas})`,
      csuGe: (areas) => `CSU general education (CSU GE ${areas})`,
      aaAs: (areas) => `SRJC associate degree areas (AA/AS ${areas})`,
    },
    areaList: (areas) => (areas.length < 2 ? areas.join('') : `${areas.slice(0, -1).join(', ')} and ${areas[areas.length - 1]}`),
    cid: (codes) => `Same as C-ID ${codes.join(' and ')} at other California colleges.`,
    about: 'About this course',
    noDescription: 'The description isn’t available right now. SRJC’s schedule didn’t return it; we’ll try again in the next update.',
    noDescriptionLink: 'Look it up in SRJC’s Schedule of Classes',
    prerequisites: 'Prerequisites',
    none: 'None',
    recommended: 'Recommended',
    sectionsHeading: (x) => `${n(x)} ${plural(x, 'section', 'sections')}`,
    seatSummary: ({ open, waitlist, full }) =>
      [open && `${n(open)} with open seats`, waitlist && `${n(waitlist)} on ${plural(waitlist, 'a waitlist', 'waitlists')}`, full && `${n(full)} full`]
        .filter(Boolean)
        .join(' · '),
    register: 'Register in Bear Cub Hub',
    onlyFit: 'Only sections that fit your filters',
    onlyFitHint: (notFitting, filters) =>
      `${notFitting ? `${n(notFitting)} ${plural(notFitting, 'section doesn’t', 'sections don’t')} fit` : 'Every section fits'}: ${filters}`,
    noneFit: 'No sections of this course fit your filters. Uncheck the box above to see them all.',
    groups: { setTimes: 'At set times', noSetTimes: 'No set meeting times' },
    groupHeading: (label, count) => `${label} · ${n(count)}`,
    groupHeadingFit: (label, count) => `${label} · ${n(count)} ${plural(count, 'fits', 'fit')} your filters`,
    showMore: (x) => `Show ${n(x)} more ${plural(x, 'section', 'sections')} (waitlisted or full)`,
    // With "Only sections that fit" on, a group's button also holds the sections outside the filters
    // (desktop-detail.png): "Show 2 more at set times (outside your filters)".
    groupWhere: { setTimes: 'at set times', noSetTimes: 'with no set times' },
    showMoreOutside: (x, where, closed, outside) =>
      `Show ${n(x)} more ${where} (${[
        outside && (closed ? `${n(outside)} outside your filters` : 'outside your filters'),
        closed && `${n(closed)} waitlisted or full`,
      ].filter(Boolean).join(', ')})`,
    linkedOne: 'Take these together: a lecture and its lab. Saving one saves both.',
    linkedMany: (labs) => `Take these together: the lecture and one of its ${n(labs)} labs. Saving a lab saves the lecture too.`,
    linkedLabel: (code) => `${code} lecture and lab, taken together`,
    sectionTopic: (title) => title,
  },

  // Words used by src/lib/format.js. The logic (merging, collapsing, ordering) lives there; the
  // words and their order live here, so another language can change both.
  format: {
    days: { M: 'Mon', T: 'Tue', W: 'Wed', R: 'Thu', F: 'Fri', S: 'Sat', U: 'Sun' },
    // ["Mon", "Wed"] -> "Mon & Wed"; ["Mon", "Wed", "Fri"] -> "Mon, Wed & Fri"
    dayList: (names) =>
      names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} & ${names[names.length - 1]}`,
    dayRun: (first, last) => `${first}–${last}`,
    // h: 1-12, m: 0-59, pm: boolean
    clock: (h, m) => `${h}:${String(m).padStart(2, '0')}`,
    meridiem: (pm) => (pm ? 'PM' : 'AM'),
    timeRange: (start, end, startMer, endMer) =>
      startMer === endMer ? `${start}–${end} ${endMer}` : `${start} ${startMer}–${end} ${endMer}`,
    timesJoin: (ranges) => ranges.join(' and '),
    // Time-first rows: "9:00 AM" large, "to 10:15 AM" under it.
    clockWithMeridiem: (clock, mer) => `${clock} ${mer}`,
    timeTo: (time) => `to ${time}`,
    sep: ' · ',
    kind: { class: 'Class', lab: 'Lab', lecture: 'Lecture' },
    formatPrefix: { hybrid: 'Hybrid', hyflex: 'HyFlex', live: 'Online, live' },
    selfPaced: 'Online, self-paced',
    plusSelfPaced: 'plus self-paced online work',
    plusArranged: 'plus hours arranged with the instructor',
    timesArranged: 'Times arranged with the instructor',
    noSetTimes: 'No set meeting times',
    moreTimes: (count) => `+${count} more ${plural(count, 'time', 'times')}`,
    oneDayLabel: (count, fieldTrip) =>
      fieldTrip ? plural(count, 'Field trip', 'Field trips') : plural(count, 'One-day meeting', 'One-day meetings'),
    oneDayDates: (dates, moreCount) =>
      (dates.length < 2 ? dates.join('') : `${dates.slice(0, -1).join(', ')} and ${dates[dates.length - 1]}`) +
      (moreCount ? ` and ${moreCount} more` : ''),
    oneDayLine: (label, groups) => `${label} · ${groups.map(({ dates, time }) => `${dates}, ${time}`).join('; ')}`,
    // Formats and places
    inPerson: 'In person',
    liveOnline: 'Meets online at set times',
    hyflexPlace: 'In person or online',
    roomTba: 'room TBA',
    place: (building, room) => (room ? `${building} ${room}` : building),
    placeList: (places) => places.join(' and '),
    placeWithCampus: (places, campus) => (places ? `${places}, ${campus}` : campus),
    campusShort: (campus) => campus.replace(/ Campus$/, ''),
    instructorName: (bannerName) => {
      // Banner gives "Last, First"; show "First Last".
      const i = bannerName.indexOf(', ');
      return i < 0 ? bannerName : `${bannerName.slice(i + 2)} ${bannerName.slice(0, i)}`;
    },
    instructorList: (names) =>
      names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`,
    staff: 'Staff',
    waitlistFull: 'waitlist full',
    noWaitlist: 'no waitlist',
    // Seats
    status: { open: 'Open', waitlist: 'Waitlist', full: 'Full' },
    seatsLeft: (x) => `${n(x)} ${plural(x, 'seat', 'seats')} left`,
    seats: (x) => `${n(x)} ${plural(x, 'seat', 'seats')}`,
    waiting: (x) => `${n(x)} waiting`,
    waitlistOpen: 'no one waiting yet',
    // Dates
    shortDate: (month, day) => `${month} ${day}`,
    dayAndDate: (weekday, month, day) => `${weekday} ${month} ${day}`,
    starts: (date) => `Starts ${date}`,
    dateRange: (from, to, weeks) => `${from} – ${to} (${weeks} ${plural(weeks, 'week', 'weeks')})`,
    oneDate: (date) => date,
    // Course
    units: (min, max) => (min === max ? `${n(min)} ${plural(min, 'unit', 'units')}` : `${n(min)}–${n(max)} units`),
    noncredit: 'Noncredit · free',
    // A section's own units (formatSectionUnits)
    unitsLab: 'Lab, units counted with the lecture',
    unitsNoncredit: 'Noncredit, no units',
    transfers: (list) => `Transfers to ${list.join(' and ')}`,
    geTag: (area, name) => (name ? `Cal-GETC ${area} · ${name}` : `Cal-GETC ${area}`),
    geNames: {
      '1A': 'English composition',
      '1B': 'Critical thinking and composition',
      '1C': 'Oral communication',
      2: 'Math',
      '3A': 'Arts',
      '3B': 'Humanities',
      4: 'Social and behavioral sciences',
      '5A': 'Physical science',
      '5B': 'Biological science',
      '5C': 'Lab',
      6: 'Ethnic studies',
    },
    requires: (code) => `Requires ${code}`,
    tags: { zero: 'Zero textbook cost', low: 'Low textbook cost', spanish: 'Taught in Spanish' },
  },

  stale: {
    title: 'Seat counts may be out of date',
    body: (parts) => `Last updated ${updatedPhrase(parts)}. Check Bear Cub Hub before you register.`,
    link: 'Open Bear Cub Hub',
  },

  loading: {
    termsIndex: 'Loading classes…',
    term: (termName) => `Loading ${termName} classes…`,
    loaded: (termName, counts) => `${termName} classes loaded. ${counts}.`,
  },

  error: {
    title: 'Can’t load classes right now',
    body: 'Check your connection. Your schedule is saved on this device and still works.',
    noTerms: 'No terms are open for registration right now. Check back soon.',
    retry: 'Try again',
    openShortlist: 'Open schedule',
  },

  shortlist: {
    title: 'Your schedule',
    docTitle: 'Your schedule',
    summary: ({ termName, sections, units, fresh }) =>
      [termName, `${n(sections)} ${plural(sections, 'section', 'sections')}`, units, fresh].filter(Boolean).join(' · '),
    units: ({ min, max }) => (min === max ? `${n(min)} ${plural(min, 'unit', 'units')}` : `${n(min)}–${n(max)} units`),
    // Saving and removing (the one live region, and the phone confirmation)
    savedStrong: 'Saved.',
    savedCount: (count) => `${n(count)} ${plural(count, 'section', 'sections')} in your schedule.`,
    savedOverlap: (codes) => `Saved, but it overlaps ${listAnd(codes)}`,
    view: 'View',
    viewLabel: 'View your schedule',
    announceSaved: (code, overlap, count) =>
      `Saved ${code}.${overlap ? ` It overlaps ${listAnd(overlap.codes)} on ${overlap.days}.` : ''} ${n(count)} ${plural(count, 'section', 'sections')} in your schedule.`,
    announceRemoved: (codes, count) => `Removed ${listAnd(codes)}. ${n(count)} ${plural(count, 'section', 'sections')} in your schedule.`,
    announceRestored: (codes, count) => `Put back ${listAnd(codes)}. ${n(count)} ${plural(count, 'section', 'sections')} in your schedule.`,
    // Conflicts
    conflictTitle: (count) => (count === 1 ? 'Time conflict' : `${n(count)} time conflicts`),
    conflictPair: (a, b, phrases) => `${a} and ${b} overlap ${phrases.join('; ')}.`,
    overlapWholeTerm: (days, time) => `${days}, ${time}, for the whole term`,
    overlapDates: (days, time, from, to) => `${days}, ${time}, from ${from} to ${to}`,
    overlapOnDate: (date, day, time) => `on ${day} ${date}, ${time}`,
    seeOther: (code) => `See other ${code} sections`,
    rowConflict: (codes) => `Conflicts with ${listAnd(codes)}`,
    // Week
    weekLabel: 'Your week',
    weekHint: 'Week view. The same sections are listed by day here and below.',
    weekDay: (day, items) => `${day}: ${items.join('; ')}`,
    weekMore: (count) => `+${n(count)}`, // more classes in one clashing block on the rail's week
    weekItem: (code, time, conflict) => `${code}, ${time}${conflict ? ', time conflict' : ''}`,
    weekFold: (from, to) => `${from}–${to} · nothing saved`,
    // Phone week: overlapping classes merged into one block that opens a list
    weekGroup: (count) => `${n(count)} classes`,
    // starts with the block's visible text ("2 classes 5:00–7:50 PM"), so voice control can use it
    weekGroupLabel: (count, day, time) => `${n(count)} classes ${time} overlap on ${day}, show them`,
    weekGroupTitle: (count, day, time) => `${n(count)} classes overlap ${day}, ${time}`,
    weekGroupClose: 'Close',
    noSetTimesTitle: 'No set meeting times',
    noSetTimesItem: (code, what) => `${code} · ${what}`,
    oneDayTitle: 'One-day meetings',
    // Rows
    sectionsTitle: 'Your sections',
    remove: (code, crn) => `Remove ${code}, CRN ${crn}, from schedule`,
    removeText: 'Remove',
    removed: (codes) => `Removed ${listAnd(codes)}`,
    undo: 'Undo',
    undoLabel: (codes) => `Undo removing ${listAnd(codes)}`,
    labFor: (lectureCrn) => `Lab for lecture CRN ${lectureCrn}`,
    lectureFor: (labCrns) => `Lecture for lab CRN ${labCrns.join(', ')}`,
    nowFull: (waitCount, hasWaitlist) => (hasWaitlist ? `Now full · waitlist ${n(waitCount)}` : 'Now full'),
    nowWaitlist: (waitCount) => `Now waitlist · ${n(waitCount)} waiting`,
    timesChanged: 'Times changed',
    cancelled: 'Cancelled by SRJC',
    savedCopy: 'Saved copy',
    // Notices
    changedTitle: (count) => `${n(count)} saved ${plural(count, 'section', 'sections')} changed since you saved ${plural(count, 'it', 'them')}`,
    changedFull: (code, crn, waitCount) =>
      waitCount > 0 ? `${code} · CRN ${crn} is now full, with a waitlist (${n(waitCount)} waiting).` : `${code} · CRN ${crn} is now full.`,
    changedWaitlist: (code, crn, waitCount) => `${code} · CRN ${crn} now has a waitlist (${n(waitCount)} waiting).`,
    changedTimes: (code, crn) => `${code} · CRN ${crn} has new days, times or dates. Check them below.`,
    changedCancelled: (code, crn) => `${code} · CRN ${crn} was cancelled.`,
    changedOk: 'Got it',
    differentTerm: (viewing, count, savedTerm) =>
      `You’re looking at ${viewing}. Your schedule has ${n(count)} ${plural(count, 'section', 'sections')} saved for ${savedTerm}.`,
    openTerm: (savedTerm) => `Open ${savedTerm} schedule`,
    offline: 'Classes didn’t load, so this is your list as you saved it. Seats and times may have changed.',
    // Shared links
    sharedTitle: 'Schedule shared with you',
    sharedBody: (count, termName) =>
      `${n(count)} ${plural(count, 'section', 'sections')} for ${termName}. Your own schedule won’t change unless you add these.`,
    addToMine: 'Add to mine',
    justView: 'Just view',
    viewingShared: (count) => `You’re viewing a shared schedule (${n(count)} ${plural(count, 'section', 'sections')}).`,
    backToMine: 'Show my schedule',
    addedShared: (added, count) => `Added ${n(added)} ${plural(added, 'section', 'sections')}. ${n(count)} in your schedule.`,
    sharedOtherTerm: 'This schedule is for a term that SRJC no longer lists.',
    notInSchedule: 'Not in this term’s schedule',
    // Empty
    emptyTitle: 'Nothing stashed yet',
    emptyBody: 'Tap the heart on any section to save it here. You’ll see your week, any time conflicts, and the CRNs to register with.',
    findClasses: 'Find classes',
    // Registration checklist
    registerTitle: 'Register in Bear Cub Hub',
    openRegistration: 'Open registration',
    openRegistrationHidden: ' in Bear Cub Hub',
    steps: (termName) => [
      ['Sign in, pick ', { b: termName }, ', then open the ', { b: 'Enter CRNs' }, ' tab.'],
      ['Copy each CRN below and paste it in. Press ', { b: '+ Add Another CRN' }, ' for the next box.'],
      ['Press ', { b: 'Add to Summary' }, ', then ', { b: 'Submit' }, '.'],
    ],
    crnListLabel: 'CRNs to enter',
    crnConflict: 'time conflict',
    copy: 'Copy',
    copyLabel: (crn, code) => `Copy CRN ${crn} (${code})`,
    copiedLabel: (crn, code) => `Copied CRN ${crn} (${code})`,
    share: 'Share schedule link',
    shareCopied: 'Link copied', // after a check icon
    shareAnnounce: 'Link copied. Paste it anywhere to open this schedule.',
    shareTitle: (termName) => `My ${termName} schedule`,
    savedHere: (termName) => `Saved in this browser for ${termName}. Send yourself the link to open it on another device.`,
    notRegistered: 'Saving doesn’t register you or hold a seat.',
  },

  privacy: {
    title: 'Privacy',
    intro: 'Class Finder doesn’t have accounts and doesn’t collect anything about you.',
    sections: [
      {
        heading: 'Your schedule',
        body: [
          'Your schedule is saved only in this browser. If you share it, the CRNs travel inside the link, and anyone with the link can see them.',
          'Otherwise it never leaves this browser: it isn’t sent to our server, so we can’t see it.',
          'It stays until you remove the sections or clear this site’s data in your browser. Another browser or device has its own, separate schedule.',
        ],
      },
      {
        heading: 'Share links',
        body: [
          'A share link carries the term and the CRNs, nothing else. They sit after the “#” in the address, which browsers don’t send to the server, so they don’t show up in our host’s logs.',
        ],
      },
      {
        heading: 'What we don’t do',
        body: [
          'No sign-in, no registration, no cookies for tracking, and no ads. We don’t store names, student ID numbers or anything you type in the search box.',
          'To register, you use SRJC’s own Bear Cub Hub. Class Finder only gives you the CRNs and a link.',
        ],
      },
      {
        heading: 'Visit counts',
        body: [
          'We count visits with Vercel Web Analytics to see whether Class Finder helps: which pages are used and how often a CRN is copied. It uses no cookies and doesn’t identify you. It records the page, not what you searched for or the CRNs in a share link.',
        ],
      },
      {
        heading: 'Feedback',
        body: [
          'The feedback form is a Google Form, so what you send is stored by Google and read only by the student who makes Class Finder. Sending feedback is up to you, and nothing on this site needs it.',
        ],
      },
      {
        heading: 'Where the class data comes from',
        body: ['Class times and seats come from SRJC’s public class schedule, which anyone can look up without signing in.'],
      },
    ],
  },

  // Short pages linked from the footer, in the same shape as privacy: title, intro, sections, links.
  // links: { to } is a page on this site; { href } is another site.
  about: {
    title: 'About Class Finder',
    intro: 'Class Finder is a free, unofficial way to search Santa Rosa Junior College classes and plan your week.',
    sections: [
      {
        heading: 'What it does',
        body: [
          'Search by subject, course number, topic or instructor. Filter by the days and times that fit your week, open seats, format, campus and what a course counts for.',
          'Save sections to your schedule to see them on a week grid, spot time conflicts, and get the CRNs you need to register.',
        ],
      },
      {
        heading: 'Where the class data comes from',
        body: [
          'Class times, seats and course details come from SRJC’s public class schedule, the same one anyone can look up without signing in.',
          'Class Finder copies it twice a day, so seat counts can be a few hours behind. Bear Cub Hub always has the latest.',
        ],
      },
      {
        heading: 'Registering',
        body: [
          'Class Finder can’t register you or hold a seat. When you’re ready, register in Bear Cub Hub with the CRNs from your schedule.',
        ],
      },
      {
        heading: 'Not made by SRJC',
        body: [
          'Class Finder is an unofficial community project. It is not made or endorsed by Santa Rosa Junior College. If anything here doesn’t match SRJC’s schedule, SRJC’s schedule is right.',
        ],
      },
    ],
    links: [
      { href: BEAR_CUB_HUB_REGISTER, label: 'Register in Bear Cub Hub' },
      { href: 'https://classes.santarosa.edu/', label: 'SRJC Schedule of Classes' },
      { to: '/privacy', label: 'Privacy' },
    ],
  },

  accessibility: {
    title: 'Accessibility',
    intro: 'Class Finder should work for everyone, including people who use a screen reader, a keyboard, zoom or voice control. Our goal is to meet the Web Content Accessibility Guidelines (WCAG) 2.2 at level AA.',
    sections: [
      {
        heading: 'What we’ve done',
        body: [
          'Everything works with a keyboard, and the control you’re on always has a clear outline.',
          'Screen readers hear result counts, saves and copies as they happen, without losing their place on the page.',
          'Text and controls meet AA color contrast, and seat status and time conflicts are always written out, never shown by color alone.',
          'Pages work on small phone screens and at 200% zoom. Animations are skipped if your device asks for less motion.',
          'The words are plain: a course is what you take, a section is one offering of it with its own CRN, days and times.',
        ],
      },
      {
        heading: 'What we’re still checking',
        body: [
          'We haven’t finished testing with screen reader users or running automated checks on every page. Some things may still be hard to use.',
        ],
      },
      {
        heading: 'Report a problem',
        body: [
          'If something is hard to use, we want to know: what page you were on, what you were trying to do, and what device or assistive technology you use. You can tell us through the feedback form.',
          'Problems with Bear Cub Hub or SRJC’s own pages are SRJC’s to fix, so please tell SRJC about those directly.',
        ],
      },
    ],
    links: [{ to: '/feedback', label: 'Send feedback' }],
  },

  feedback: {
    title: 'Send feedback',
    intro: 'Tell us what’s broken, confusing or missing, or what helped. It takes a minute and doesn’t need an account.',
    sections: [
      {
        heading: 'How it works',
        body: [
          'The feedback form is a Google Form. It goes to the student who makes Class Finder. Please don’t include your student ID or password.',
          'If a class’s times or seats look wrong here, check Bear Cub Hub or SRJC’s Schedule of Classes. They are always right. Problems with Bear Cub Hub itself are SRJC’s to fix.',
        ],
      },
    ],
    links: [
      { href: FEEDBACK_FORM, label: 'Open the feedback form' },
      { href: 'https://classes.santarosa.edu/', label: 'SRJC Schedule of Classes' },
      { to: '/', label: 'Back to classes' },
    ],
  },

  notFound: {
    title: 'Page not found',
    intro: 'There’s no page at this address. The link may be old or have a typo.',
    sections: [],
    links: [
      { to: '/', label: 'Search classes' },
      { to: '/schedule', label: 'Open your schedule' },
    ],
  },

  docTitle: (page) => (page ? `${page} · Class Finder (unofficial)` : 'Class Finder (unofficial): SRJC class search'),
};

export default en;
