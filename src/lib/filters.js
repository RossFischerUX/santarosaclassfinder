// Filters for the results list (spec "Research: search and filter patterns", "Design rules after
// review (v2)", design/README.md "Filter counts"). Pure functions, shared by the phone filter sheet
// and the desktop panel (build task 8).
//
// - Filters narrow SECTIONS. A course shows if any of its sections match, listing only those.
// - OR within a group (Tue or Thu is allowed; Cal-GETC or UC), AND across groups.
// - Days and times: a section fits only if EVERY weekly meeting starts and ends inside the picked
//   days and times. One-day meetings (field trips, exams) never count against them. Sections with
//   no set weekly times are kept or hidden by Format, never by days and times; while a day or time
//   filter is on they are listed apart ("Plus N sections with no set meeting times").

import { t } from '../strings/index.js';
import { sectionUnitRange, toMinutes } from './format.js';

// ---------- Options ----------

export const DAYS = ['M', 'T', 'W', 'R', 'F', 'S', 'U']; // Banner's letters, Monday first
const DAY_SLUGS = { M: 'mon', T: 'tue', W: 'wed', R: 'thu', F: 'fri', S: 'sat', U: 'sun' };

// Minutes from midnight. Morning = ends by noon; afternoon = noon to 5 PM; evening = starts at 5 PM
// or later. Picked times combine, so Morning + Afternoon fits an 11 AM–1 PM class.
export const TIMES = {
  morning: [0, 12 * 60],
  afternoon: [12 * 60, 17 * 60],
  evening: [17 * 60, 24 * 60],
};
export const TIME_KEYS = Object.keys(TIMES);

// One format per section, in the sheet's order.
// No "times arranged" option: a section whose times are arranged with the instructor counts under how
// it's taught (in person, or online self-paced), and shows in the no-set-times box.
export const FORMATS = ['in-person', 'hybrid', 'live', 'self-paced', 'hyflex'];

// Unit ranges. A section with variable units (0.5–3) matches every range it overlaps.
export const UNIT_BUCKETS = [
  { key: 'lt1', lo: 0, hi: 1 },
  { key: '1', lo: 1, hi: 2 },
  { key: '2', lo: 2, hi: 3 },
  { key: '3', lo: 3, hi: 4 },
  { key: '4', lo: 4, hi: 5 },
  { key: '5', lo: 5, hi: Infinity },
];

const CAL_GETC_AREAS = ['1A', '1B', '1C', '2', '3A', '3B', '4', '5A', '5B', '5C', '6'];

export const SORTS = ['', 'code', 'time', 'seats']; // '' = best match when searching, else code

export const DEFAULT_FILTERS = Object.freeze({
  days: [],
  times: [], // TIME_KEYS
  range: null, // { from, to } in minutes: "Set exact times instead" (replaces the time tiles)
  open: false,
  formats: FORMATS,
  ge: [],
  campuses: [],
  units: [],
  zeroCost: false,
  spanish: false,
  noncredit: true,
});

export function campusKey(campus) {
  return String(campus || 'none')
    .toLowerCase()
    .replace(/ campus$/, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

// Keys a course counts for: "uc", "csu", "cal-getc", "cal-getc-1a", "igetc", "csu-ge", "aa-as".
export function geKeys(course) {
  const keys = new Set();
  for (const x of course.transfer || []) keys.add(x.toLowerCase());
  for (const g of course.ge || []) {
    const cal = /^Cal-?GETC Area (\w+)$/i.exec(g);
    if (cal) {
      keys.add('cal-getc');
      keys.add(`cal-getc-${cal[1].toLowerCase()}`);
    } else if (/^IGETC\b/.test(g)) keys.add('igetc');
    else if (/^CSU (Area|US)\b/.test(g)) keys.add('csu-ge');
    else if (/^AA\/AS\b/.test(g)) keys.add('aa-as');
  }
  return keys;
}

// ---------- Facts about one section, worked out once ----------

const factsCache = new WeakMap();

export function sectionFormat(section, timed) {
  if (section.format === 'online') return timed.length ? 'live' : 'self-paced';
  if (section.format === 'hybrid' || section.format === 'hyflex') return section.format;
  return 'in-person';
}

export function sectionFacts(course, section) {
  let f = factsCache.get(section);
  if (f) return f;
  const timed = (section.meetings || [])
    .filter((m) => m.days?.length && m.start && m.end)
    .map((m) => ({ days: m.days, start: toMinutes(m.start), end: toMinutes(m.end) }));
  const format = sectionFormat(section, timed);
  f = {
    timed,
    format,
    // Why a section has no set weekly times: self-paced online, arranged with the instructor, or
    // something else (one-day meetings only, times not set yet).
    untimedKind: timed.length ? null : section.timesArranged ? 'arranged' : format === 'self-paced' ? 'self-paced' : 'other',
    meetsOn: new Set(timed.flatMap((m) => m.days)),
    campus: campusKey(section.campus),
    // A linked lab carries no units of its own; it matches the course's (it's saved with its lecture).
    units: (/^B\d+$/.test(section.linked || '') ? sectionUnitRange(course.units) : sectionUnitRange(section.units ?? course.units)) ?? { min: 0, max: 0 },
    ge: geKeys(course),
    open: section.status === 'open',
    seatsAvailable: section.status === 'open' ? Math.max(0, section.seats?.available ?? 0) : 0,
    zeroCost: section.textbookCost === 'zero',
    spanish: !!section.spanish,
    noncredit: !!course.noncredit,
  };
  factsCache.set(section, f);
  return f;
}

// ---------- Matching ----------

export const dayTimeActive = (F) => F.days.length > 0 || F.times.length > 0 || !!F.range;

// Picked times as merged [from, to] ranges, or null for "any time".
export function timeRanges(F) {
  if (F.range) return [[F.range.from, F.range.to]];
  if (!F.times.length) return null;
  const list = TIME_KEYS.filter((k) => F.times.includes(k)).map((k) => [...TIMES[k]]);
  const merged = [];
  for (const r of list) {
    const last = merged[merged.length - 1];
    if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1]);
    else merged.push(r);
  }
  return merged;
}

// Untimed sections always fit (they are handled by Format).
export function fitsDayTime(facts, days, ranges) {
  if (!facts.timed.length) return true;
  return facts.timed.every(
    (m) =>
      (days.length === 0 || m.days.every((d) => days.includes(d))) &&
      (!ranges || ranges.some(([a, b]) => m.start >= a && m.end <= b)),
  );
}

const unitsOverlap = (units, bucket) => units.min < bucket.hi && units.max >= bucket.lo;
const bucket = (key) => UNIT_BUCKETS.find((b) => b.key === key);

// Whether a section has one option of a group (used for counts and matching).
const HAS = {
  days: (f, d) => f.meetsOn.has(d),
  formats: (f, k) => f.format === k,
  ge: (f, k) => f.ge.has(k),
  campuses: (f, k) => f.campus === k,
  units: (f, k) => unitsOverlap(f.units, bucket(k)),
};

// Each group's test. Order matters only for readability.
const GROUPS = {
  daytime: (f, F, c) => fitsDayTime(f, F.days, c.ranges),
  open: (f, F) => !F.open || f.open,
  formats: (f, F) => F.formats.includes(f.format),
  ge: (f, F) => !F.ge.length || F.ge.some((k) => f.ge.has(k)),
  campuses: (f, F) => !F.campuses.length || F.campuses.includes(f.campus),
  units: (f, F) => !F.units.length || F.units.some((k) => unitsOverlap(f.units, bucket(k))),
  zeroCost: (f, F) => !F.zeroCost || f.zeroCost,
  spanish: (f, F) => !F.spanish || f.spanish,
  noncredit: (f, F) => F.noncredit || !f.noncredit,
};
const GROUP_KEYS = Object.keys(GROUPS);

export function sectionMatches(course, section, F) {
  const f = sectionFacts(course, section);
  const ctx = { ranges: timeRanges(F) };
  return GROUP_KEYS.every((g) => GROUPS[g](f, F, ctx));
}

// hits: [{ course, ... }] in display order. Returns the same hits with `sections` (only the
// matching ones), split into those listed normally and the no-set-times box.
// -> { main, noSetTimes, totals: { courses, sections, timed }, box: { sections, courses, selfPaced, arranged, other } }
export function applyFilters(hits, F) {
  const split = dayTimeActive(F);
  const ctx = { ranges: timeRanges(F) };
  const main = [];
  const noSetTimes = [];
  const box = { sections: 0, courses: 0, selfPaced: 0, arranged: 0, other: 0 };
  let sections = 0;
  let timed = 0;
  let courses = 0;
  for (const hit of hits) {
    const listed = [];
    const apart = [];
    for (const s of hit.course.sections) {
      const f = sectionFacts(hit.course, s);
      if (!GROUP_KEYS.every((g) => GROUPS[g](f, F, ctx))) continue;
      sections++;
      if (f.timed.length) timed++;
      if (split && !f.timed.length) {
        apart.push(s);
        box[f.untimedKind === 'self-paced' ? 'selfPaced' : f.untimedKind]++;
      } else listed.push(s);
    }
    if (listed.length || apart.length) courses++;
    if (listed.length) main.push({ ...hit, sections: listed });
    if (apart.length) noSetTimes.push({ ...hit, sections: apart });
  }
  box.sections = noSetTimes.reduce((n, h) => n + h.sections.length, 0);
  box.courses = noSetTimes.length;
  return { main, noSetTimes, totals: { courses, sections, timed }, box };
}

// ---------- Counts on every option (design/README.md "Filter counts") ----------
//
// Groups where choices add up (days, times, format, campus, counts for, units, noncredit):
//   - nothing picked in the group (it allows everything): each option shows how many sections in
//     your results have it ({ n }) (for days and times: meet on that day / at least partly then);
//   - a picked option shows how many of your results have it ({ n });
//   - an unpicked option shows how many sections it would add ({ add }).
// Narrowing checkboxes (open seats, zero textbook cost, Spanish) show how many of your results
// have the property ({ n }), counted as if that checkbox were off.
// -> { days: { M: {n}|{add}, ... }, times, formats, ge, campuses, units, open, zeroCost, spanish,
//      noncredit, range, hidesFull, totals }

export function filterCounts(hits, F) {
  const ctx = { ranges: timeRanges(F) };
  const rows = [];
  for (const hit of hits) for (const s of hit.course.sections) rows.push(sectionFacts(hit.course, s));

  // For each row: which groups pass; how many fail.
  const pass = rows.map((f) => GROUP_KEYS.map((g) => GROUPS[g](f, F, ctx)));
  const fails = pass.map((p) => p.reduce((n, ok) => n + (ok ? 0 : 1), 0));
  const gi = Object.fromEntries(GROUP_KEYS.map((g, i) => [g, i]));
  // Passes every group except g.
  const others = (r, g) => fails[r] === 0 || (fails[r] === 1 && !pass[r][gi[g]]);
  const all = (r) => fails[r] === 0;

  const count = (pred) => {
    let n = 0;
    for (let r = 0; r < rows.length; r++) if (pred(r, rows[r])) n++;
    return n;
  };

  // OR groups with "has" tests.
  const orGroup = (g, options, picked) => {
    const out = {};
    for (const o of options) {
      if (!picked.length || picked.includes(o)) out[o] = { n: count((r, f) => all(r) && HAS[g](f, o)) };
      else out[o] = { add: count((r, f) => others(r, g) && HAS[g](f, o) && !pass[r][gi[g]]) };
    }
    return out;
  };

  // Days and times: only sections with set weekly times count. With nothing picked, or for a picked
  // option, the number is how many results meet then (on that day; at least partly in that time),
  // so Mon stays pickable even when no section meets on Mondays only.
  const days = {};
  for (const d of DAYS) {
    if (!F.days.length || F.days.includes(d)) days[d] = { n: count((r, f) => all(r) && f.meetsOn.has(d)) };
    else {
      const wider = [...F.days, d];
      days[d] = { add: count((r, f) => others(r, 'daytime') && f.timed.length > 0 && !pass[r][gi.daytime] && fitsDayTime(f, wider, ctx.ranges)) };
    }
  }

  const times = {};
  for (const k of TIME_KEYS) {
    const [a, b] = TIMES[k];
    if (F.range || !F.times.length || F.times.includes(k)) {
      times[k] = { n: count((r, f) => all(r) && f.timed.some((m) => m.start < b && m.end > a)) };
    } else {
      const wider = timeRanges({ ...F, times: [...F.times, k] });
      times[k] = { add: count((r, f) => others(r, 'daytime') && f.timed.length > 0 && !pass[r][gi.daytime] && fitsDayTime(f, F.days, wider)) };
    }
  }

  const formats = {};
  for (const k of FORMATS) {
    formats[k] = F.formats.includes(k)
      ? { n: count((r, f) => all(r) && f.format === k) }
      : { add: count((r, f) => others(r, 'formats') && f.format === k) };
  }

  const present = (g, key) => [...new Set(rows.flatMap((f) => (g === 'ge' ? [...f.ge] : [f[key]])))];

  return {
    days,
    times,
    formats,
    range: F.range ? { n: count((r, f) => all(r) && f.timed.length > 0) } : null,
    ge: orGroup('ge', [...new Set([...present('ge'), ...F.ge])], F.ge),
    campuses: orGroup('campuses', [...new Set([...present('campuses', 'campus'), ...F.campuses])], F.campuses),
    units: orGroup('units', UNIT_BUCKETS.map((b) => b.key), F.units),
    open: { n: count((r, f) => others(r, 'open') && f.open) },
    hidesFull: count((r, f) => others(r, 'open') && !f.open),
    zeroCost: { n: count((r, f) => others(r, 'zeroCost') && f.zeroCost) },
    spanish: { n: count((r, f) => others(r, 'spanish') && f.spanish) },
    noncredit: F.noncredit
      ? { n: count((r, f) => all(r) && f.noncredit) }
      : { add: count((r, f) => others(r, 'noncredit') && f.noncredit) },
  };
}

// The number on an option and whether it is a dead end (0 and would not help): aria-disabled.
export function countValue(c) {
  if (!c) return { value: 0, adds: false };
  return 'add' in c ? { value: c.add, adds: true } : { value: c.n, adds: false };
}

// ---------- Options that come from the term's data ----------

const optionsCache = new WeakMap();

// Campuses, largest first; Counts for options that exist in this term.
export function termOptions(courses) {
  let o = optionsCache.get(courses);
  if (o) return o;
  const campusCounts = new Map();
  const ge = new Set();
  for (const c of courses) {
    for (const k of geKeys(c)) ge.add(k);
    for (const s of c.sections) {
      const k = campusKey(s.campus);
      if (!campusCounts.has(k)) campusCounts.set(k, { key: k, name: s.campus, count: 0 });
      campusCounts.get(k).count++;
    }
  }
  const campuses = [...campusCounts.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  const geGroups = [
    { key: 'transfer', options: ['uc', 'csu'].filter((k) => ge.has(k)) },
    { key: 'cal-getc', options: ['cal-getc', ...CAL_GETC_AREAS.map((a) => `cal-getc-${a.toLowerCase()}`)].filter((k) => ge.has(k)) },
    { key: 'other', options: ['igetc', 'csu-ge', 'aa-as'].filter((k) => ge.has(k)) },
  ].filter((g) => g.options.length);
  o = { campuses, geGroups, geKeys: geGroups.flatMap((g) => g.options) };
  optionsCache.set(courses, o);
  return o;
}

// Keep only options that exist (a shared link from another term, a typo in the address).
export function sanitizeFilters(F, options) {
  const campusKeys = new Set(options.campuses.map((c) => c.key));
  const geSet = new Set(options.geKeys);
  const ge = F.ge.filter((k) => geSet.has(k));
  const campuses = F.campuses.filter((k) => campusKeys.has(k));
  if (ge.length === F.ge.length && campuses.length === F.campuses.length) return F;
  return { ...F, ge, campuses };
}

// ---------- Labels ----------

export function geLabel(key) {
  const w = t.filters.ge;
  if (w[key]) return w[key];
  const m = /^cal-getc-(\w+)$/.exec(key);
  if (m) {
    const area = m[1].toUpperCase();
    return w.calGetcArea(area, t.format.geNames[area]);
  }
  return key;
}

export function campusLabel(key, options) {
  const c = options?.campuses.find((x) => x.key === key);
  return c ? t.format.campusShort(c.name) : key;
}

export function formatMinutes(mins) {
  const h24 = Math.floor(mins / 60) % 24;
  const m = mins % 60;
  const h = h24 % 12 === 0 ? 12 : h24 % 12;
  return { text: t.format.clock(h, m), mer: t.format.meridiem(h24 >= 12) };
}

export function rangeLabel(range) {
  const a = formatMinutes(range.from);
  const b = formatMinutes(range.to);
  return t.format.timeRange(a.text, b.text, a.mer, b.mer);
}

// "1 to 4.5 units", "Less than 1 unit", "5 or more units"; runs of neighbouring ranges merge.
export function unitsLabel(keys) {
  const idx = UNIT_BUCKETS.map((b, i) => (keys.includes(b.key) ? i : -1)).filter((i) => i >= 0);
  const runs = [];
  for (const i of idx) {
    const last = runs[runs.length - 1];
    if (last && i === last[1] + 1) last[1] = i;
    else runs.push([i, i]);
  }
  return t.filters.unitsList(runs.map(([a, b]) => t.filters.unitsRange(UNIT_BUCKETS[a], UNIT_BUCKETS[b])));
}

export function dayLabel(d) {
  return t.format.days[d];
}

// ---------- Applied-filter chips ----------

// [{ key, label, clear: (F) => F }] in the sheet's order. The count on the Filters button is the
// number of chips.
export function filterChips(F, options) {
  const w = t.filters.chips;
  const chips = [];
  if (F.days.length) {
    chips.push({ key: 'days', label: w.days(DAYS.filter((d) => F.days.includes(d)).map(dayLabel)), clear: (x) => ({ ...x, days: [] }) });
  }
  if (F.range) chips.push({ key: 'range', label: rangeLabel(F.range), clear: (x) => ({ ...x, range: null }) });
  for (const k of TIME_KEYS) {
    if (F.times.includes(k)) chips.push({ key: `time-${k}`, label: w.times[k], clear: (x) => ({ ...x, times: x.times.filter((y) => y !== k) }) });
  }
  if (F.open) chips.push({ key: 'open', label: w.open, clear: (x) => ({ ...x, open: false }) });
  if (!sameSet(F.formats, FORMATS)) {
    // One or two left out reads shorter as what's gone ("No self-paced online", noresults.png).
    const left = FORMATS.filter((k) => !F.formats.includes(k));
    const names = FORMATS.filter((k) => F.formats.includes(k)).map((k) => t.filters.formats[k].label);
    const label = F.formats.length && left.length <= 2 ? w.formatsExcept(left.map((k) => w.formatShort[k])) : w.formats(names);
    chips.push({ key: 'formats', label, clear: (x) => ({ ...x, formats: FORMATS }) });
  }
  for (const k of F.ge) chips.push({ key: `ge-${k}`, label: w.ge(k, geLabel(k)), clear: (x) => ({ ...x, ge: x.ge.filter((y) => y !== k) }) });
  for (const k of F.campuses) {
    chips.push({ key: `campus-${k}`, label: campusLabel(k, options), clear: (x) => ({ ...x, campuses: x.campuses.filter((y) => y !== k) }) });
  }
  if (F.units.length) chips.push({ key: 'units', label: unitsLabel(F.units), clear: (x) => ({ ...x, units: [] }) });
  if (F.zeroCost) chips.push({ key: 'zero', label: w.zeroCost, clear: (x) => ({ ...x, zeroCost: false }) });
  if (F.spanish) chips.push({ key: 'spanish', label: w.spanish, clear: (x) => ({ ...x, spanish: false }) });
  if (!F.noncredit) chips.push({ key: 'noncredit', label: w.noNoncredit, clear: (x) => ({ ...x, noncredit: true }) });
  return chips;
}

function sameSet(a, b) {
  return a.length === b.length && a.every((x) => b.includes(x));
}

export function isDefault(F) {
  return filterChips(F, null).length === 0;
}

// ---------- Sorting ----------

const firstStart = (hit) => {
  let best = Infinity;
  for (const s of hit.sections ?? hit.course.sections) {
    for (const m of sectionFacts(hit.course, s).timed) best = Math.min(best, m.start);
  }
  return best;
};
const openSeats = (hit) => (hit.sections ?? hit.course.sections).reduce((n, s) => n + sectionFacts(hit.course, s).seatsAvailable, 0);

// sort '' keeps the given order (best match, or catalog order with no search). The sort is stable,
// so ties keep that order too.
export function sortHits(hits, sort, compareCourses) {
  if (sort === 'code' && compareCourses) return [...hits].sort((a, b) => compareCourses(a.course, b.course));
  if (sort === 'time') {
    const key = new Map(hits.map((h) => [h, firstStart(h)]));
    return [...hits].sort((a, b) => key.get(a) - key.get(b));
  }
  if (sort === 'seats') {
    const key = new Map(hits.map((h) => [h, openSeats(h)]));
    return [...hits].sort((a, b) => key.get(b) - key.get(a));
  }
  return hits;
}

// ---------- The address (?q=…&days=tue,thu&time=evening&open=1) ----------

const listParam = (v) => (v ? v.split(',').map((x) => x.trim()).filter(Boolean) : []);
const hhmm = (mins) => `${String(Math.floor(mins / 60)).padStart(2, '0')}${String(mins % 60).padStart(2, '0')}`;

function parseRange(v) {
  const m = /^(\d{2})(\d{2})-(\d{2})(\d{2})$/.exec(v || '');
  if (!m) return null;
  const from = Number(m[1]) * 60 + Number(m[2]);
  const to = Number(m[3]) * 60 + Number(m[4]);
  return from < to && to <= 24 * 60 ? { from, to } : null;
}

// URLSearchParams -> { filters, sort }. Anything unknown is ignored.
export function filtersFromParams(params) {
  const bySlug = Object.fromEntries(Object.entries(DAY_SLUGS).map(([d, s]) => [s, d]));
  const days = DAYS.filter((d) => listParam(params.get('days')).some((s) => bySlug[s.toLowerCase()] === d));
  const timeParam = params.get('time');
  const range = parseRange(timeParam);
  const times = range ? [] : TIME_KEYS.filter((k) => listParam(timeParam).includes(k));
  const formatParam = params.get('format');
  const formats = formatParam == null ? FORMATS : formatParam === 'none' ? [] : FORMATS.filter((k) => listParam(formatParam).includes(k));
  const unitKeys = UNIT_BUCKETS.map((b) => b.key);
  const sort = params.get('sort');
  return {
    filters: {
      days,
      times,
      range,
      open: params.get('open') === '1',
      formats: formats.length || formatParam === 'none' ? formats : FORMATS,
      ge: [...new Set(listParam(params.get('ge')).map((x) => x.toLowerCase()))],
      campuses: [...new Set(listParam(params.get('campus')).map((x) => x.toLowerCase()))],
      units: unitKeys.filter((k) => listParam(params.get('units')).includes(k)),
      zeroCost: params.get('ztc') === '1',
      spanish: params.get('spanish') === '1',
      noncredit: params.get('noncredit') !== '0',
    },
    sort: SORTS.includes(sort) ? sort : '',
  };
}

// -> [[key, value], …] for the non-default parts only, in a fixed order.
export function filtersToEntries(F, sort = '') {
  const e = [];
  if (F.days.length) e.push(['days', DAYS.filter((d) => F.days.includes(d)).map((d) => DAY_SLUGS[d]).join(',')]);
  if (F.range) e.push(['time', `${hhmm(F.range.from)}-${hhmm(F.range.to)}`]);
  else if (F.times.length) e.push(['time', TIME_KEYS.filter((k) => F.times.includes(k)).join(',')]);
  if (F.open) e.push(['open', '1']);
  if (!sameSet(F.formats, FORMATS)) e.push(['format', F.formats.length ? FORMATS.filter((k) => F.formats.includes(k)).join(',') : 'none']);
  if (F.ge.length) e.push(['ge', F.ge.join(',')]);
  if (F.campuses.length) e.push(['campus', F.campuses.join(',')]);
  if (F.units.length) e.push(['units', UNIT_BUCKETS.filter((b) => F.units.includes(b.key)).map((b) => b.key).join(',')]);
  if (F.zeroCost) e.push(['ztc', '1']);
  if (F.spanish) e.push(['spanish', '1']);
  if (!F.noncredit) e.push(['noncredit', '0']);
  if (sort) e.push(['sort', sort]);
  return e;
}

// Readable query string: commas, colons and spaces (as +) stay as they are.
export function toQueryString(entries) {
  const enc = (s) => encodeURIComponent(s).replace(/%2C/gi, ',').replace(/%3A/gi, ':').replace(/%20/g, '+');
  const s = entries.filter(([, v]) => v !== '' && v != null).map(([k, v]) => `${k}=${enc(v)}`).join('&');
  return s ? `?${s}` : '';
}

// Stable key for a filter state (memo keys, remounting lists).
export function filtersKey(F) {
  return toQueryString(filtersToEntries(F));
}
