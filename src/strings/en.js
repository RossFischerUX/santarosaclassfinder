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

export default {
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

  results: {
    heading: (termName) => `Classes, ${termName}`,
    counts: ({ courses, sections }) =>
      `${n(courses)} ${plural(courses, 'course', 'courses')} · ${n(sections)} ${plural(sections, 'section', 'sections')}`,
    seatsAsOf: ({ unit, n: x }) => {
      if (unit === 'min') return `Seats as of ${x} min ago`;
      if (unit === 'h') return `Seats as of ${x} h ago`;
      return `Seats as of ${x} ${plural(x, 'day', 'days')} ago`;
    },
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
