// Every piece of UI text lives here so a Spanish file (es.js) can be added later with the same keys.
// Functions take numbers or pre-formatted parts and return whole phrases, so word order can change
// per language.

const nf = new Intl.NumberFormat('en-US');
const n = (x) => nf.format(x);
const plural = (x, one, many) => (x === 1 ? one : many);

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
  },

  links: {
    bearCubHubRegister: BEAR_CUB_HUB_REGISTER,
    scheduleOfClasses: 'https://classes.santarosa.edu/',
  },

  header: {
    homeLabel: 'Class Finder, home',
    termLabel: 'Term',
    shortlistLabel: (count) => `Shortlist, ${n(count)} ${plural(count, 'section', 'sections')}`,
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
  },

  search: {
    label: 'Search courses',
    placeholder: 'Search courses: biology, art 1',
    placeholderMore: 'Add a topic',
    hint: 'Separate topics with commas to see courses matching any of them.',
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
    was: (oldCode) => `was ${oldCode}`,
    moreTimesHint: 'see all on the course page',
    descriptionHeading: 'Also mention your topics in the description',
    descriptionList: (names, more) =>
      `${names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')}, and ${names[names.length - 1]}`}${more ? `, and ${n(more)} more` : ''}.`,
    descriptionShow: (count) => `Show ${n(count)} ${plural(count, 'course', 'courses')}`,
    courseName: (code, title, noncredit) => `${code} · ${title}${noncredit ? ' (noncredit)' : ''}`,
    noMatches: (topics) => `No courses match ${topics.map((x) => `“${x}”`).join(' or ')}.`,
    noMatchesHint: 'Check the spelling, try a shorter word, or remove a topic.',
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
    crn: (crn) => `CRN ${crn}`,
    copyPrefix: 'Copy ',
    copyFor: (code) => ` (${code})`,
    copied: '✓ Copied',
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
    noResultsHint: 'Remove a filter or clear them all. Your search topics stay.',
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
    showMore: (x) => `Show ${n(x)} more ${plural(x, 'section', 'sections')} (waitlisted or full)`,
    linkedOne: 'Take these together: a lecture and its lab. Saving one saves both.',
    linkedMany: (labs) => `Take these together: the lecture and one of its ${n(labs)} labs.`,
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
    body: 'Check your connection. Your shortlist is saved on this device and still works.',
    noTerms: 'No terms are open for registration right now. Check back soon.',
    retry: 'Try again',
    openShortlist: 'Open shortlist',
  },

  pages: {
    shortlist: 'Shortlist',
    about: 'About Class Finder',
    feedback: 'Send feedback',
    privacy: 'Privacy',
    accessibility: 'Accessibility',
    notFound: 'Page not found',
    comingSoon: 'This page is coming soon.',
    notFoundBody: 'There’s no page at this address.',
    backToClasses: 'Back to classes',
  },

  docTitle: (page) => (page ? `${page} · Class Finder (unofficial)` : 'Class Finder (unofficial): SRJC class search'),
};

export default en;
