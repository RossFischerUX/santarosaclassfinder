import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  DEFAULT_FILTERS,
  FORMATS,
  applyFilters,
  campusKey,
  countValue,
  filterChips,
  filterCounts,
  filtersFromParams,
  filtersToEntries,
  fitsDayTime,
  geKeys,
  isDefault,
  sanitizeFilters,
  sectionFacts,
  sectionMatches,
  sortHits,
  termOptions,
  timeRanges,
  toQueryString,
  unitsLabel,
} from './filters.js';
import { compareCourses, defaultOrder } from './search.js';

const term = JSON.parse(readFileSync(new URL('../../data/202730.json', import.meta.url)));
const hits = defaultOrder(term.courses).map((course) => ({ course, topics: [] }));
const F = (over = {}) => ({ ...DEFAULT_FILTERS, ...over });
const bySection = new Map(term.courses.flatMap((c) => c.sections.map((s) => [s.crn, { course: c, section: s }])));
const matches = (crn, over) => {
  const { course, section } = bySection.get(crn);
  return sectionMatches(course, section, F(over));
};
const facts = (crn) => {
  const { course, section } = bySection.get(crn);
  return sectionFacts(course, section);
};
const allSections = [...bySection.values()];
const total = allSections.length;

test('defaults keep every section and course', () => {
  const r = applyFilters(hits, DEFAULT_FILTERS);
  assert.equal(r.totals.sections, total);
  assert.equal(r.totals.courses, term.courses.length);
  assert.equal(r.noSetTimes.length, 0, 'no box without a day or time filter');
  assert.ok(isDefault(DEFAULT_FILTERS));
});

test('formats: each section has exactly one, from the real data', () => {
  assert.equal(facts('31855').format, 'in-person'); // ENGL C1000 Tue & Thu evening
  assert.equal(facts('32161').format, 'live'); // ITAL 2 online, live
  assert.equal(facts('32524').format, 'hybrid'); // PHIL 11
  assert.equal(facts('30236').format, 'hyflex'); // CS 82.2B
  assert.equal(facts('30072').format, 'arranged'); // AGRI 99I, times arranged
  const counts = Object.fromEntries(FORMATS.map((k) => [k, allSections.filter((x) => facts(x.section.crn).format === k).length]));
  assert.equal(Object.values(counts).reduce((a, b) => a + b), total);
  assert.equal(counts.arranged, allSections.filter((x) => x.section.timesArranged).length);
  for (const k of FORMATS) assert.ok(counts[k] > 0, `${k} has sections`);
});

test('days: every weekly meeting must fall on a picked day', () => {
  assert.ok(matches('31855', { days: ['T', 'R'] }));
  assert.ok(!matches('31855', { days: ['T'] }), 'Tue & Thu does not fit Tue only');
  assert.ok(matches('31855', { days: ['M', 'T', 'W', 'R', 'F'] }));
  assert.ok(matches('32524', { days: ['T'] }), 'PHIL 11 hybrid: its self-paced part has no day');
});

test('one-day meetings never count against day filters (NRM 84 field trips)', () => {
  const f = facts('31812');
  assert.deepEqual([...f.meetsOn], ['R']);
  assert.ok(matches('31812', { days: ['R'] }));
  assert.ok(matches('32300', { days: ['T', 'R', 'S'] }), 'ADED 766.5 one-day dates are ignored');
});

test('times: a meeting must start and end inside the picked times; picks combine', () => {
  assert.ok(matches('31855', { times: ['evening'] })); // 5:00–6:50 PM
  assert.ok(!matches('31855', { times: ['afternoon'] }));
  assert.ok(matches('31812', { times: ['morning'] })); // 9:00–11:50 AM
  // AGBU 151A meets 8:00–11:45 and 1:00–4:45: every pattern must fit.
  assert.ok(!matches('31752', { times: ['morning'] }));
  assert.ok(matches('31752', { times: ['morning', 'afternoon'] }));
  assert.deepEqual(timeRanges(F({ times: ['morning', 'afternoon'] })), [[0, 1020]]);
  assert.deepEqual(timeRanges(F({ times: ['morning', 'evening'] })), [[0, 720], [1020, 1440]]);
  // An 11 AM–1 PM class fits Morning + Afternoon but neither alone.
  const f = { timed: [{ days: ['M'], start: 660, end: 780 }] };
  assert.ok(fitsDayTime(f, [], [[0, 1020]]));
  assert.ok(!fitsDayTime(f, [], [[0, 720], [1020, 1440]]));
});

test('custom time range replaces the tiles', () => {
  assert.ok(matches('31855', { range: { from: 17 * 60, to: 19 * 60 } }));
  assert.ok(!matches('31487', { range: { from: 17 * 60, to: 19 * 60 } })); // MATH 25 ends 7:50 PM
  assert.ok(matches('31855', { range: { from: 17 * 60, to: 19 * 60 }, times: ['morning'] }), 'tiles ignored with a range');
});

test('sections with no set times: kept by days/times, moved to the box only while one is on', () => {
  const on = applyFilters(hits, F({ days: ['T', 'R'], times: ['evening'] }));
  const off = applyFilters(hits, F());
  const untimed = allSections.filter((x) => !facts(x.section.crn).timed.length).length;
  assert.equal(on.box.sections, untimed, 'every untimed section is still there, in the box');
  assert.equal(on.box.selfPaced + on.box.arranged + on.box.other, on.box.sections);
  assert.ok(on.main.every((h) => h.sections.every((s) => sectionFacts(h.course, s).timed.length)));
  assert.equal(on.totals.sections, on.totals.timed + on.box.sections);
  assert.ok(off.main.some((h) => h.sections.some((s) => !sectionFacts(h.course, s).timed.length)), 'mixed in normally');
  // Format hides them: no self-paced or arranged means only "other" untimed remain.
  const noUntimed = applyFilters(hits, F({ days: ['T'], formats: ['in-person', 'hybrid', 'live', 'hyflex'] }));
  assert.equal(noUntimed.box.selfPaced + noUntimed.box.arranged, 0);
});

test('a course lists only its matching sections', () => {
  const r = applyFilters(hits, F({ days: ['T', 'R'], times: ['evening'] }));
  const engl = r.main.find((h) => h.course.id === 'ENGL C1000');
  assert.ok(engl);
  assert.ok(engl.sections.length < engl.course.sections.length);
  assert.ok(engl.sections.some((s) => s.crn === '31855'));
});

test('open seats, zero textbook cost, Spanish, noncredit', () => {
  const open = applyFilters(hits, F({ open: true }));
  assert.equal(open.totals.sections, allSections.filter((x) => x.section.status === 'open').length);
  const ztc = applyFilters(hits, F({ zeroCost: true }));
  assert.equal(ztc.totals.sections, allSections.filter((x) => x.section.textbookCost === 'zero').length);
  const es = applyFilters(hits, F({ spanish: true }));
  assert.equal(es.totals.sections, allSections.filter((x) => x.section.spanish).length);
  const credit = applyFilters(hits, F({ noncredit: false }));
  assert.ok(credit.main.every((h) => !h.course.noncredit));
  assert.equal(credit.totals.courses, term.courses.filter((c) => !c.noncredit).length);
});

test('campus: OR within the group; all campuses listed, largest first', () => {
  const { campuses } = termOptions(term.courses);
  assert.equal(campuses.length, 14);
  assert.equal(campuses[0].key, 'santa-rosa');
  for (let i = 1; i < campuses.length; i++) assert.ok(campuses[i - 1].count >= campuses[i].count);
  const two = applyFilters(hits, F({ campuses: ['santa-rosa', 'petaluma'] }));
  assert.equal(two.totals.sections, campuses[0].count + campuses.find((c) => c.key === 'petaluma').count);
  assert.equal(campusKey('Public Safety Training Center'), 'public-safety-training-center');
});

test('units: variable units match on any overlap', () => {
  // AGRI 99I is 0.5–8 units: it matches "less than 1", "3 to 3.5" and "5 or more".
  assert.ok(matches('30072', { units: ['lt1'] }));
  assert.ok(matches('30072', { units: ['3'] }));
  assert.ok(matches('30072', { units: ['5'] }));
  assert.ok(!matches('31855', { units: ['3'] }), '4 units is not 3 to 3.5');
  assert.ok(matches('31855', { units: ['3', '4'] }));
  assert.equal(unitsLabel(['1', '2', '3', '4']), '1 to 4.5 units');
  assert.equal(unitsLabel(['lt1']), 'Less than 1 unit');
  assert.equal(unitsLabel(['3', '5']), '3 to 3.5 units, 5 or more units');
});

test('counts for: GE and transfer areas, OR within the group', () => {
  const engl = term.courses.find((c) => c.id === 'ENGL C1000');
  assert.ok(geKeys(engl).has('cal-getc-1a'));
  assert.ok(geKeys(engl).has('cal-getc'));
  assert.ok(geKeys(engl).has('uc'));
  const any = applyFilters(hits, F({ ge: ['cal-getc'] }));
  const area = applyFilters(hits, F({ ge: ['cal-getc-1a'] }));
  const both = applyFilters(hits, F({ ge: ['cal-getc-1a', 'uc'] }));
  assert.ok(area.totals.sections < any.totals.sections);
  assert.ok(both.totals.sections >= area.totals.sections);
  const { geKeys: options } = termOptions(term.courses);
  assert.ok(options.includes('cal-getc-1a') && options.includes('aa-as') && options.includes('igetc'));
});

test('AND across groups', () => {
  const a = applyFilters(hits, F({ open: true, campuses: ['petaluma'] }));
  const expected = allSections.filter((x) => x.section.status === 'open' && x.section.campus === 'Petaluma Campus').length;
  assert.equal(a.totals.sections, expected);
});

test('counts: "+N" on unpicked options adds exactly that many sections', () => {
  const base = F({ days: ['T', 'R'], times: ['evening'], open: true, ge: ['cal-getc'] });
  const c = filterCounts(hits, base);
  const now = applyFilters(hits, base).totals.sections;
  // Morning would add sections; checking it adds exactly that number.
  const morning = countValue(c.times.morning);
  assert.equal(morning.adds, true);
  assert.equal(applyFilters(hits, { ...base, times: ['evening', 'morning'] }).totals.sections, now + morning.value);
  // Adding Monday
  const mon = countValue(c.days.M);
  assert.equal(mon.adds, true);
  assert.equal(applyFilters(hits, { ...base, days: ['T', 'R', 'M'] }).totals.sections, now + mon.value);
  // Adding a campus to an empty group is not "+N": it shows how many of the results are there.
  const sr = countValue(c.campuses['santa-rosa']);
  assert.equal(sr.adds, false);
  assert.equal(applyFilters(hits, { ...base, campuses: ['santa-rosa'] }).totals.sections, sr.value);
  // Picked options: how many in the results; formats add up to the total.
  const sum = FORMATS.reduce((n, k) => n + countValue(c.formats[k]).value, 0);
  assert.equal(sum, now);
  // An unchecked format adds its sections back.
  const less = { ...base, formats: FORMATS.filter((k) => k !== 'self-paced') };
  const c2 = filterCounts(hits, less);
  const sp = countValue(c2.formats['self-paced']);
  assert.equal(sp.adds, true);
  assert.equal(applyFilters(hits, less).totals.sections + sp.value, now);
});

test('counts: narrowing checkboxes count results with the property, as if off', () => {
  const base = F({ campuses: ['petaluma'] });
  const c = filterCounts(hits, base);
  assert.equal(c.open.n, applyFilters(hits, { ...base, open: true }).totals.sections);
  assert.equal(c.open.n + c.hidesFull, applyFilters(hits, base).totals.sections);
  const on = filterCounts(hits, { ...base, open: true });
  assert.equal(on.open.n, c.open.n, 'same number when checked');
  assert.equal(c.zeroCost.n, applyFilters(hits, { ...base, zeroCost: true }).totals.sections);
  assert.equal(c.spanish.n, applyFilters(hits, { ...base, spanish: true }).totals.sections);
  // Noncredit: unchecked shows what it would add back.
  const nc = filterCounts(hits, F({ noncredit: false }));
  assert.equal(nc.noncredit.add, allSections.filter((x) => x.course.noncredit).length);
});

test('counts: with no day picked, a day counts results that meet on it', () => {
  const c = filterCounts(hits, F({ campuses: ['santa-rosa'] }));
  const mon = allSections.filter((x) => x.section.campus === 'Santa Rosa Campus' && facts(x.section.crn).meetsOn.has('M')).length;
  assert.equal(c.days.M.n, mon);
  assert.ok(c.times.morning.n > 0);
});

test('counts: 0 options are still listed', () => {
  const c = filterCounts(hits, F({ campuses: ['guerneville'], days: ['U'] }));
  for (const d of ['M', 'T', 'W', 'R', 'F', 'S', 'U']) assert.ok(c.days[d], d);
  assert.ok(Object.keys(c.units).length === 6);
});

test('chips: one per applied filter, each removable; Clear all keeps topics (the caller)', () => {
  const options = termOptions(term.courses);
  const f = F({ days: ['T', 'R'], times: ['evening'], open: true, ge: ['cal-getc'], campuses: ['petaluma'], noncredit: false });
  const chips = filterChips(f, options);
  assert.deepEqual(chips.map((c) => c.label), ['Only Tue, Thu', '5 PM or later', 'Open seats', 'Counts for Cal-GETC', 'Petaluma', 'No noncredit courses']);
  let x = f;
  for (const c of chips) x = c.clear(x);
  assert.ok(isDefault(x));
});

test('address: short, readable, and round-trips', () => {
  const f = F({ days: ['R', 'T'], times: ['evening'], open: true, ge: ['cal-getc'], formats: ['in-person', 'hybrid'], units: ['3'], noncredit: false });
  const qs = toQueryString([['q', 'psychology, us history'], ...filtersToEntries(f, 'time')]);
  assert.equal(qs, '?q=psychology,+us+history&days=tue,thu&time=evening&open=1&format=in-person,hybrid&ge=cal-getc&units=3&noncredit=0&sort=time');
  const back = filtersFromParams(new URLSearchParams(qs));
  assert.deepEqual(back.filters, { ...f, days: ['T', 'R'] });
  assert.equal(back.sort, 'time');
  assert.equal(new URLSearchParams(qs).get('q'), 'psychology, us history');
  // Defaults write nothing.
  assert.deepEqual(filtersToEntries(DEFAULT_FILTERS), []);
  // Custom range, no formats.
  const r = F({ range: { from: 17 * 60 + 30, to: 21 * 60 }, formats: [] });
  const qs2 = toQueryString(filtersToEntries(r));
  assert.equal(qs2, '?time=1730-2100&format=none');
  assert.deepEqual(filtersFromParams(new URLSearchParams(qs2)).filters, r);
  // Junk is ignored.
  const junk = filtersFromParams(new URLSearchParams('days=funday&time=2500-0100&format=teleport&sort=random&units=99'));
  assert.deepEqual(junk.filters, DEFAULT_FILTERS);
  assert.equal(junk.sort, '');
  const s = sanitizeFilters(F({ campuses: ['mars', 'petaluma'], ge: ['xyz'] }), termOptions(term.courses));
  assert.deepEqual(s.campuses, ['petaluma']);
  assert.deepEqual(s.ge, []);
});

test('sort: start time, open seats, course number', () => {
  const r = applyFilters(hits, F({ days: ['T', 'R'], times: ['evening'] }));
  const byTime = sortHits(r.main, 'time');
  const firstStarts = byTime.map((h) => Math.min(...h.sections.flatMap((s) => sectionFacts(h.course, s).timed.map((m) => m.start))));
  for (let i = 1; i < firstStarts.length; i++) assert.ok(firstStarts[i - 1] <= firstStarts[i]);
  const bySeats = sortHits(r.main, 'seats');
  const seats = (h) => h.sections.reduce((n, s) => n + sectionFacts(h.course, s).seatsAvailable, 0);
  for (let i = 1; i < bySeats.length; i++) assert.ok(seats(bySeats[i - 1]) >= seats(bySeats[i]));
  const byCode = sortHits([...r.main].reverse(), 'code', compareCourses);
  assert.deepEqual(byCode.map((h) => h.course.id), r.main.map((h) => h.course.id));
  assert.equal(sortHits(r.main, ''), r.main);
});

test('counting is fast enough to run on every change', () => {
  const started = performance.now();
  for (let i = 0; i < 10; i++) filterCounts(hits, F({ days: ['T', 'R'], times: ['evening'], open: true, ge: ['cal-getc'] }));
  const ms = (performance.now() - started) / 10;
  assert.ok(ms < 50, `${ms.toFixed(1)} ms`);
  console.log(`# filterCounts over ${total} sections: ${ms.toFixed(1)} ms`);
});

test('format chip: one or two left out reads as what is gone', () => {
  const label = (formats) => filterChips(F({ formats }), null).find((c) => c.key === 'formats').label;
  assert.equal(label(FORMATS.filter((k) => k !== 'self-paced')), 'No self-paced online');
  assert.equal(label(['in-person', 'hybrid', 'hyflex', 'arranged']), 'No live online or self-paced online');
  assert.equal(label(['in-person']), 'Format: In person');
});

test('units filter: sections Banner lists as "0–5" (CHEM 3B, 12B) count as 5 units, labs too', () => {
  const chem = hits.filter((h) => ['CHEM 3B', 'CHEM 12B'].includes(h.course.id));
  const lt1 = applyFilters(chem, F({ units: ['lt1'] }));
  assert.equal(lt1.totals.sections, 0);
  const five = applyFilters(chem, F({ units: ['5'] }));
  assert.equal(five.totals.sections, chem.reduce((n, h) => n + h.course.sections.length, 0));
});
