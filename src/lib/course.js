// The course detail page's logic (spec build task 5, "Course detail"): what a course counts for,
// its prerequisite text, and its sections grouped the way the page lists them. Pure functions; the
// words are in src/strings (t.course).

import { compareSections, geTags } from './format.js';
import { isDefault, sectionFacts, sectionMatches } from './filters.js';

// ---------- What the course counts for ----------

const byArea = (a, b) => a.localeCompare(b, 'en', { numeric: true });

// Areas of one GE pattern: ["Cal-GETC Area 4", "IGETC Area 4", "IGETC US History"] with prefix
// "IGETC" -> ["4", "US History"].
function areasOf(ge, pattern) {
  const out = [];
  for (const g of ge) {
    const m = new RegExp(`^${pattern}\\s+(?:Area\\s+)?(.+)$`).exec(g);
    if (m && !out.includes(m[1])) out.push(m[1]);
  }
  return out.sort(byArea);
}

// { calGetc: ["Cal-GETC 4 · Social and behavioral sciences"], others: [{ key, areas }], cid: ["PSY 110"] }
// Every GE pattern the course lists: Cal-GETC as tags (the one students transfer with now), the
// older patterns as one sentence, in plain words first and then the code.
export function countsFor(course) {
  const ge = course.ge || [];
  const others = [
    { key: 'igetc', areas: areasOf(ge, 'IGETC') },
    { key: 'csuGe', areas: areasOf(ge, 'CSU').map((a) => a.replace(/^Area\s+/, '')) },
    { key: 'aaAs', areas: areasOf(ge, 'AA/AS') },
  ].filter((p) => p.areas.length);
  return { calGetc: geTags(course), others, cid: course.cid || [] };
}

// ---------- Prerequisites ----------

// Banner repeats the course code before the text ("ART 7B Prerequisite: Course Completion of ART 7A
// with a grade of C or higher."). Show only the requirement. null = none.
export function prerequisiteText(course) {
  if (!course.prerequisites) return null;
  const text = course.prerequisites.replace(/^.*?Prerequisites?:\s*/i, '').trim();
  return text || null;
}

// ---------- Sections ----------

// Linked lecture and lab sections (CHEM 3B, 12B): Banner codes them A1 (lecture) and B1 (its labs).
// A student takes the lecture and one of its labs together. Returns units in which each linked set
// is one item: { crn, lecture, labs } or { crn, section }. A lab whose lecture isn't in the data
// stays on its own.
export function sectionUnits(sections) {
  const lectures = new Map();
  for (const s of sections) {
    const m = /^A(\d+)$/.exec(s.linked || '');
    if (m) lectures.set(m[1], { crn: s.crn, lecture: s, labs: [] });
  }
  const units = [];
  for (const s of sections) {
    const m = /^([AB])(\d+)$/.exec(s.linked || '');
    if (m && m[1] === 'A') units.push(lectures.get(m[2]));
    else if (m && lectures.has(m[2])) lectures.get(m[2]).labs.push(s);
    else units.push({ crn: s.crn, section: s });
  }
  for (const u of units) if (u.labs) u.labs.sort(compareSections);
  return units;
}

export const unitSections = (u) => (u.section ? [u.section] : [u.lecture, ...u.labs]);
const lead = (u) => u.section ?? u.lecture;

// A linked set is open when the lecture and at least one of its labs have open seats: a student
// needs a seat in both.
export function unitOpen(u) {
  if (u.section) return u.section.status === 'open';
  return u.lecture.status === 'open' && u.labs.some((s) => s.status === 'open');
}

// { open, waitlist, full } over every section of the course.
export function seatSummary(sections) {
  const c = { open: 0, waitlist: 0, full: 0 };
  for (const s of sections) c[s.status === 'open' ? 'open' : s.status === 'waitlist' ? 'waitlist' : 'full']++;
  return c;
}

// The detail page's two groups. F: the filters carried in the address (null or default = none).
// onlyFit: list only sections that fit them. A linked set fits when its lecture fits and at least
// one lab does (only the fitting labs are listed).
// -> { filtersOn, notFitting, groups: [{ key: 'setTimes' | 'noSetTimes', open: units, more: units, count }] }
//    open: sections with open seats, by start time; more: waitlisted or full ones (behind
//    "Show N more"). A group with no open sections lists everything in `open`.
export function detailGroups(course, F, { onlyFit = true } = {}) {
  const filtersOn = !!F && !isDefault(F);
  const fits = (s) => !filtersOn || sectionMatches(course, s, F);
  const all = sectionUnits(course.sections);
  let shownSections = 0;
  const listed = [];
  // With "only sections that fit" on: units that don't fit at all. Each group offers them after its
  // own fitting sections ("Show 2 more at set times (outside your filters)", desktop-detail.png).
  const outside = [];
  for (const u of all) {
    let unit = u;
    if (filtersOn && onlyFit) {
      if (u.section) {
        if (!fits(u.section)) {
          outside.push(u);
          continue;
        }
      } else {
        const labs = u.labs.filter(fits);
        if (!fits(u.lecture) || !labs.length) {
          outside.push(u);
          continue;
        }
        unit = { ...u, labs };
      }
    }
    shownSections += unitSections(unit).length;
    listed.push(unit);
  }
  // Without the "only" box, count what would be hidden so the label can say so.
  let fitting = 0;
  if (filtersOn) {
    for (const u of all) {
      if (u.section) fitting += fits(u.section) ? 1 : 0;
      else if (fits(u.lecture)) {
        const labs = u.labs.filter(fits).length;
        fitting += labs ? 1 + labs : 0;
      }
    }
  }
  const notFitting = filtersOn ? course.sections.length - fitting : 0;

  const timed = (u) => sectionFacts(course, lead(u)).timed.length > 0;
  const byTime = (a, b) => compareSections(lead(a), lead(b));
  // Each group: open (shown first), more (behind its "Show N more" button), count (sections that
  // fit, or all of them without filters), closed / outsideCount (what "more" holds, for its label).
  const groups = [
    { key: 'setTimes', test: timed },
    { key: 'noSetTimes', test: (u) => !timed(u) },
  ].map(({ key, test }) => {
    const sorted = listed.filter(test).sort(byTime);
    const away = outside.filter(test).sort(byTime);
    const open = sorted.filter(unitOpen);
    const rest = sorted.filter((u) => !unitOpen(u));
    const count = sectionsIn(sorted);
    const [shown, more] = open.length ? [open, rest] : [rest, []];
    return { key, open: shown, more: [...more, ...away], count, closed: sectionsIn(more), outsideCount: sectionsIn(away) };
  });
  return { filtersOn, onlyFit: filtersOn && onlyFit, notFitting, shownSections, groups };
}

// Number of sections in a list of units (for "Show 7 more sections").
export const sectionsIn = (units) => units.reduce((n, u) => n + unitSections(u).length, 0);
