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

  course: {
    title: (code, title) => `${code}: ${title}`,
    comingSoon: 'The full course page, with every section, is coming soon.',
    notFound: 'This course isn’t in the current term’s schedule.',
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
