// What to say and offer when a search or a set of filters shows nothing (spec "Search and filter
// patterns" → Zero results / No results; design/README.md "No results"). Pure functions.
//
// Two cases:
//   - explainNoResults: the search found courses, but no section passes every filter. Says what
//     didn't match, offers one-change fixes that bring sections back (with counts, most first),
//     names removals that don't help, and ranks the filters by how many sections each one removed.
//   - explainNoMatches: the search itself found nothing (a typo, or a topic not taught this term).
//     Offers single words from a several-word topic that do match.
//
// Every fix carries `target: { group, option }` naming the filter it changes, so the desktop panel
// (build task 8) can outline that control while the suggestion is hovered or focused:
//   group:  'daytime' | 'open' | 'formats' | 'ge' | 'campuses' | 'units' | 'more' | 'search'
//   option: the option the fix toggles: 'days' (the whole day row), 'morning' | 'afternoon' |
//           'evening', 'range', a format key ('self-paced'), a GE key ('cal-getc-1a'), a campus key,
//           'zeroCost' | 'spanish' | 'noncredit', or null for the whole group.

import { t } from '../strings/index.js';
import { formatDays } from './format.js';
import { compareCourses } from './search.js';
import {
  DEFAULT_FILTERS,
  FORMATS,
  TIME_KEYS,
  applyFilters,
  campusLabel,
  dayTimeActive,
  filterChips,
  filtersKey,
  fitsDayTime,
  geLabel,
  rangeLabel,
  sectionFacts,
  sectionMatches,
  timeRanges,
  unitsLabel,
} from './filters.js';

const MAX_FIXES = 4;
const PREVIEW_CODES = 3;

// The filter fields behind each group of filters.js's matching rules.
const GROUP_FIELDS = {
  daytime: ['days', 'times', 'range'],
  open: ['open'],
  formats: ['formats'],
  ge: ['ge'],
  campuses: ['campuses'],
  units: ['units'],
  zeroCost: ['zeroCost'],
  spanish: ['spanish'],
  noncredit: ['noncredit'],
};
const GROUPS = Object.keys(GROUP_FIELDS);

// Panel group (task 8) for a matching group.
const PANEL_GROUP = { zeroCost: 'more', spanish: 'more', noncredit: 'more' };
const panelGroup = (g) => PANEL_GROUP[g] ?? g;

// Panel group and option for one applied-filter chip (filterChips keys).
function chipTarget(key) {
  if (key === 'days') return { group: 'daytime', option: 'days' };
  if (key === 'range') return { group: 'daytime', option: 'range' };
  if (key.startsWith('time-')) return { group: 'daytime', option: key.slice(5) };
  if (key === 'open') return { group: 'open', option: 'open' };
  if (key === 'formats') return { group: 'formats', option: null };
  if (key.startsWith('ge-')) return { group: 'ge', option: key.slice(3) };
  if (key.startsWith('campus-')) return { group: 'campuses', option: key.slice(7) };
  if (key === 'units') return { group: 'units', option: null };
  if (key === 'zero') return { group: 'more', option: 'zeroCost' };
  return { group: 'more', option: key }; // spanish, noncredit
}

const differs = (a, b) => JSON.stringify(a) !== JSON.stringify(b);
export function activeGroups(F) {
  return GROUPS.filter((g) => GROUP_FIELDS[g].some((k) => differs(F[k], DEFAULT_FILTERS[k])));
}

// The default filters with only group g taken from F.
function onlyGroup(F, g) {
  const out = { ...DEFAULT_FILTERS };
  for (const k of GROUP_FIELDS[g]) out[k] = F[k];
  return out;
}

// Group g set back to its default, everything else kept.
function withoutGroup(F, g) {
  const out = { ...F };
  for (const k of GROUP_FIELDS[g]) out[k] = DEFAULT_FILTERS[k];
  return out;
}

// How many of the search's sections each active group turns away, most first.
// -> [{ group, removed, alone }] where `alone` means this group by itself leaves nothing (for days
// and times: no section with set times fits them).
export function rankBlockers(hits, F) {
  const groups = activeGroups(F);
  const ranges = timeRanges(F);
  const out = groups.map((group) => ({ group, removed: 0, alone: false }));
  let total = 0;
  for (const { course } of hits) {
    for (const s of course.sections) {
      total++;
      for (const b of out) if (!sectionMatches(course, s, onlyGroup(F, b.group))) b.removed++;
    }
  }
  for (const b of out) {
    if (b.group === 'daytime') {
      b.removed = 0;
      let fits = 0;
      for (const { course } of hits) {
        for (const s of course.sections) {
          const f = sectionFacts(course, s);
          if (!f.timed.length) continue;
          if (fitsDayTime(f, F.days, ranges)) fits++;
          else b.removed++;
        }
      }
      b.alone = fits === 0;
    } else b.alone = b.removed === total;
  }
  // Most removed first; ties keep the sheet's order.
  return out.sort((a, b) => b.removed - a.removed);
}

// A few course codes that would come back, in catalog order.
function previewCodes(result) {
  const courses = [...new Set([...result.main, ...result.noSetTimes].map((h) => h.course))].sort(compareCourses);
  const unique = courses.map((c) => c.id);
  return { codes: unique.slice(0, PREVIEW_CODES), more: Math.max(0, unique.length - PREVIEW_CODES) };
}

const groupName = (g) => t.noResults.groupNames[panelGroup(g)] ?? null;

// A filter's name in a sentence: the group's heading, or the checkbox's own words for one-box groups.
function blockerName(g, F, options) {
  if (g === 'open' || panelGroup(g) === 'more') {
    const key = { open: 'open', zeroCost: 'zero', spanish: 'spanish', noncredit: 'noncredit' }[g];
    return filterChips(F, options).find((c) => c.key === key)?.label ?? groupName(g);
  }
  return groupName(g);
}

// Every one-change candidate: each chip removed; each left-out format put back; and, where a group
// has several chips that only widen together (several times, Counts for or campus picks), the
// whole group cleared.
function candidates(F, options) {
  const w = t.noResults;
  const chips = filterChips(F, options);
  const list = [];
  for (const chip of chips) {
    if (chip.key === 'formats') continue; // handled per format below
    const target = chipTarget(chip.key);
    list.push({ key: `remove-${chip.key}`, kind: 'remove', chip: chip.label, label: w.remove(chip.label, target.group === 'open' ? null : groupName(target.group)), target, filters: chip.clear(F) });
  }
  const left = FORMATS.filter((k) => !F.formats.includes(k));
  for (const k of left) {
    list.push({ key: `include-${k}`, kind: 'include', label: w.include(k), target: { group: 'formats', option: k }, filters: { ...F, formats: FORMATS.filter((x) => x === k || F.formats.includes(x)) } });
  }
  if (left.length > 1) {
    list.push({ key: 'all-formats', kind: 'group', label: w.allFormats, target: { group: 'formats', option: null }, filters: { ...F, formats: FORMATS } });
  }
  const multi = [
    ['daytime', chips.filter((c) => c.key.startsWith('time-'))],
    ['ge', chips.filter((c) => c.key.startsWith('ge-'))],
    ['campuses', chips.filter((c) => c.key.startsWith('campus-'))],
  ];
  for (const [g, cs] of multi) {
    if (cs.length < 2) continue;
    const filters = g === 'daytime' ? { ...F, times: [] } : withoutGroup(F, g);
    list.push({ key: `group-${g}`, kind: 'group', label: w.removeAll(cs.map((c) => c.label), groupName(g)), target: { group: g, option: null }, filters });
  }
  return list;
}

// Words for "what didn't match": the days and times as a phrase ("Tue & Thu evenings").
export function whenPhrase(F) {
  const w = t.noResults.when;
  const days = F.days.length ? formatDays(F.days) : null;
  if (F.range) return w.range(days, rangeLabel(F.range));
  const times = TIME_KEYS.filter((k) => F.times.includes(k));
  return w.tiles(days, times);
}

function reasonText(blocker, F, options, subject) {
  const w = t.noResults.why;
  switch (blocker.group) {
    case 'daytime':
      return w.daytime(subject, whenPhrase(F));
    case 'formats':
      return w.formats(subject, FORMATS.filter((k) => F.formats.includes(k)).map((k) => t.filters.formats[k].label));
    case 'ge':
      return w.ge(subject, F.ge.map(geLabel));
    case 'campuses':
      return w.campuses(subject, F.campuses.map((k) => campusLabel(k, options)));
    case 'units':
      return w.units(subject, unitsLabel(F.units));
    default:
      return w[blocker.group](subject);
  }
}

// hits: the search's results before filters (or every course, with no search).
// allHits: every course (for "search all courses instead").
// -> { kind: 'filters', heading, reason, blockers, fixes, noHelp, total }
export function explainNoResults({ hits, allHits = null, filters: F, options = null, topics = [] }) {
  const w = t.noResults;
  const subject = topics.length ? w.subject(topics) : null;
  const blockers = rankBlockers(hits, F);
  const total = hits.reduce((n, h) => n + h.course.sections.length, 0);

  // Try every one-change fix.
  const seen = new Set([filtersKey(F)]);
  const tried = [];
  for (const c of candidates(F, options)) {
    const key = filtersKey(c.filters);
    if (seen.has(key)) continue;
    seen.add(key);
    const r = applyFilters(hits, c.filters);
    tried.push({ ...c, courses: r.totals.courses, sections: r.totals.sections, preview: previewCodes(r), result: r });
  }
  const helps = tried.filter((c) => c.sections > 0);
  helps.sort((a, b) => b.courses - a.courses || b.sections - a.sections);
  const fixes = helps.slice(0, MAX_FIXES).map(({ result, ...c }) => ({
    ...c,
    // Putting self-paced back while days/times are on: they have no set times, so they fit.
    detail: c.key === 'include-self-paced' && dayTimeActive(F) ? w.fitsSchedule : w.preview(c.preview.codes, c.preview.more),
  }));
  const noHelp = tried.filter((c) => c.kind === 'remove' && c.sections === 0).map((c) => c.chip);

  // Dropping the search keeps the filters: only after the fixes that keep it.
  if (topics.length && allHits) {
    const r = applyFilters(allHits, F);
    if (r.totals.sections > 0) {
      const preview = previewCodes(r);
      fixes.push({
        key: 'search',
        kind: 'search',
        label: w.searchAll(topics),
        target: { group: 'search', option: null },
        topics: [],
        courses: r.totals.courses,
        sections: r.totals.sections,
        preview,
        detail: w.searchAllDetail,
      });
    }
  }

  const alone = blockers.find((b) => b.alone);
  const reason = alone
    ? reasonText(alone, F, options, subject)
    : blockers.length
      ? w.together(topics.length ? topics : null, total, blockerName(blockers[0].group, F, options), blockers[0].removed)
      : '';

  return {
    kind: 'filters',
    heading: activeGroups(F).length + (topics.length ? 1 : 0) > 1 ? w.headingAll : w.headingOne,
    reason,
    prompt: fixes.length ? w.tryOne : w.noSingleFix,
    blockers,
    fixes,
    noHelp,
    total,
  };
}

// The search found nothing at all. search(topics) -> hits (the search's main matches).
// -> { kind: 'search', heading, hint, fixes: [{ key, kind: 'word', label, topics, courses, sections, detail }] }
export function explainNoMatches({ topics, search, filters: F = DEFAULT_FILTERS, minLength = 3 }) {
  const w = t.noResults;
  const fixes = [];
  const seen = new Set(topics.map((x) => x.toLowerCase()));
  for (const topic of topics) {
    const words = topic.split(/\s+/).filter((x) => x.length >= minLength);
    if (words.length < 2) continue;
    for (const word of words) {
      const key = word.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      const r = applyFilters(search([word]), F);
      if (!r.totals.sections) continue;
      const preview = previewCodes(r);
      fixes.push({
        key: `word-${key}`,
        kind: 'word',
        label: w.searchWord(word),
        target: { group: 'search', option: null },
        topics: [word],
        courses: r.totals.courses,
        sections: r.totals.sections,
        preview,
        detail: w.preview(preview.codes, preview.more),
      });
    }
  }
  fixes.sort((a, b) => b.courses - a.courses || b.sections - a.sections);
  return { kind: 'search', heading: w.searchHeading(topics), hint: w.searchHint, fixes: fixes.slice(0, MAX_FIXES) };
}
