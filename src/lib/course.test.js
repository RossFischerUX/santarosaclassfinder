import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { countsFor, detailGroups, prerequisiteText, sectionsIn, sectionUnits, seatSummary, unitOpen } from './course.js';
import { DEFAULT_FILTERS, filtersFromParams } from './filters.js';

const term = JSON.parse(readFileSync(new URL('../../data/202730.json', import.meta.url)));
const course = (id) => term.courses.find((c) => c.id === id);
const F = (query) => filtersFromParams(new URLSearchParams(query)).filters;
const crns = (units) => units.flatMap((u) => (u.section ? [u.section.crn] : [u.lecture.crn, ...u.labs.map((s) => s.crn)]));

test('counts for: Cal-GETC tags, the older patterns with their areas, C-ID (PSYC C1000, detail.png)', () => {
  const c = countsFor(course('PSYC C1000'));
  assert.deepEqual(c.calGetc, ['Cal-GETC 4 · Social and behavioral sciences']);
  assert.deepEqual(c.others, [
    { key: 'igetc', areas: ['4'] },
    { key: 'csuGe', areas: ['D', 'D9'] },
    { key: 'aaAs', areas: ['4', 'D'] },
  ]);
  assert.deepEqual(c.cid, ['PSY 110']);
  // Noncredit course with no patterns at all
  assert.deepEqual(countsFor(course('ADED 731.3')), { calGetc: [], others: [], cid: [] });
});

test('prerequisites: the requirement without Banner\'s repeated code; null when there is none', () => {
  assert.equal(prerequisiteText(course('ART 7B')), 'Course Completion of ART 7A with a grade of C or higher.');
  assert.equal(prerequisiteText(course('PSYC C1000')), null);
  assert.equal(prerequisiteText({ prerequisites: '' }), null);
});

test('linked lecture and labs (CHEM 12B): each lecture A1 with its B1 labs, as one unit', () => {
  const units = sectionUnits(course('CHEM 12B').sections);
  assert.equal(units.length, 2);
  assert.equal(units[0].lecture.crn, '31296');
  assert.deepEqual(units[0].labs.map((s) => s.crn), ['31354', '31355']);
  assert.deepEqual(units[1].labs.map((s) => s.crn), ['31357', '31358']);
  // CHEM 3B also has an unlinked "Lecture and lab" section, which stays on its own.
  const chem3b = sectionUnits(course('CHEM 3B').sections);
  assert.ok(chem3b.some((u) => u.section?.crn === '32498'));
  assert.equal(sectionsIn(chem3b), course('CHEM 3B').sections.length);
});

test('a linked set is open only when the lecture and one of its labs are', () => {
  const s = (status) => ({ status });
  assert.equal(unitOpen({ lecture: s('open'), labs: [s('full'), s('open')] }), true);
  assert.equal(unitOpen({ lecture: s('open'), labs: [s('waitlist')] }), false);
  assert.equal(unitOpen({ lecture: s('waitlist'), labs: [s('open')] }), false);
});

test('ENGL C1000: set times vs no set times, open first, the rest behind "Show more"', () => {
  const c = course('ENGL C1000');
  const r = detailGroups(c, null);
  assert.equal(r.filtersOn, false);
  assert.equal(r.notFitting, 0);
  const [timed, untimed] = r.groups;
  assert.equal(timed.key, 'setTimes');
  const total = c.sections.length; // seats and sections change with each data refresh
  assert.equal(timed.count + untimed.count, total);
  for (const g of r.groups) {
    assert.ok(g.open.every((u) => u.section.status === 'open'));
    assert.ok(g.more.every((u) => u.section.status !== 'open'));
  }
  assert.ok(untimed.more.length > 0); // waitlisted or full online sections, behind "Show more"
  const seats = seatSummary(c.sections);
  assert.equal(seats.open + seats.waitlist + seats.full, total);
});

test('a group with no open sections lists them all (nothing to put first)', () => {
  const r = detailGroups(course('CHEM 12B'), null);
  const timed = r.groups.find((g) => g.key === 'setTimes');
  assert.equal(timed.more.length, 0);
  assert.equal(sectionsIn(timed.open), 6);
});

test('only sections that fit: off without filters, counts the ones that don\'t', () => {
  const c = course('ENGL C1000');
  assert.equal(detailGroups(c, DEFAULT_FILTERS).filtersOn, false);
  const filters = F('days=tue,thu&time=evening');
  const on = detailGroups(c, filters);
  assert.equal(on.filtersOn, true);
  assert.deepEqual(crns(on.groups[0].open), ['31855']); // results.png's Tue & Thu 5:00 PM section
  assert.equal(on.notFitting, 49 - on.shownSections);
  const off = detailGroups(c, filters, { onlyFit: false });
  assert.equal(off.shownSections, 49);
  assert.equal(off.notFitting, on.notFitting);
});

test('linked set with filters: the lecture must fit, and only fitting labs are listed', () => {
  const c = course('CHEM 12B');
  const r = detailGroups(c, F('days=tue,thu'));
  // Lecture A1 meets Mon & Wed, so its set is out; A2 (Tue & Thu) keeps both Tue/Thu labs.
  assert.deepEqual(crns(r.groups[0].open), ['31356', '31357', '31358']);
  assert.equal(r.notFitting, 3);
});

test('only sections that fit: each group holds its own outside-the-filters sections behind "Show N more"', () => {
  const c = course('ENGL C1000');
  const on = detailGroups(c, F('days=tue,thu&time=evening'));
  assert.equal(on.onlyFit, true);
  const total = on.groups.reduce((n, g) => n + g.count + sectionsIn(g.more) - g.closed, 0);
  // Every section is either listed as fitting or behind a group's button.
  assert.equal(on.groups.reduce((n, g) => n + sectionsIn(g.open) + sectionsIn(g.more), 0), 49);
  assert.equal(total, 49);
  assert.equal(on.groups.reduce((n, g) => n + g.outsideCount, 0), on.notFitting);
  const off = detailGroups(c, F('days=tue,thu&time=evening'), { onlyFit: false });
  assert.equal(off.onlyFit, false);
  assert.ok(off.groups.every((g) => g.outsideCount === 0));
});
