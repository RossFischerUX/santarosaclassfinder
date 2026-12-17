import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  compareSections,
  formatDays,
  formatDayBlock,
  formatPlaceLine,
  formatInstructors,
  formatSectionDates,
  formatShortDate,
  formatTimeRange,
  formatTransfer,
  formatSectionUnits,
  formatUnits,
  geTags,
  prereqSummary,
  sectionDetailLine,
  sectionHeadline,
  sectionTags,
  sectionTimeBlocks,
  seatStatus,
  seatText,
  termBounds,
  weeksBetween,
} from './format.js';

const term = JSON.parse(readFileSync(new URL('../../data/202730.json', import.meta.url)));
const bounds = termBounds(term.courses);
const course = (id) => term.courses.find((c) => c.id === id);
function bySection(crn) {
  for (const c of term.courses) for (const s of c.sections) if (s.crn === crn) return { course: c, section: s };
  throw new Error(`CRN ${crn} not in data/202730.json`);
}
const headline = (crn, opts) => sectionHeadline(bySection(crn).section, opts).lines;

test('days: short names, "&" for two, runs of three or more collapse', () => {
  assert.equal(formatDays(['M', 'W']), 'Mon & Wed');
  assert.equal(formatDays(['R', 'T']), 'Tue & Thu');
  assert.equal(formatDays(['T']), 'Tue');
  assert.equal(formatDays(['M', 'T', 'W', 'R', 'F']), 'Mon–Fri');
  assert.equal(formatDays(['W', 'R', 'F']), 'Wed–Fri');
  assert.equal(formatDays(['M', 'W', 'F']), 'Mon, Wed & Fri');
  assert.equal(formatDays(['S', 'U']), 'Sat & Sun');
  assert.equal(formatDays([]), '');
});

test('time ranges: one AM/PM when both ends share it, en dash, 12 is noon', () => {
  assert.equal(formatTimeRange('09:00', '10:15'), '9:00–10:15 AM');
  assert.equal(formatTimeRange('17:00', '18:50'), '5:00–6:50 PM');
  assert.equal(formatTimeRange('11:00', '12:15'), '11:00 AM–12:15 PM');
  assert.equal(formatTimeRange('12:00', '13:15'), '12:00–1:15 PM');
  assert.equal(formatTimeRange('00:30', '01:00'), '12:30–1:00 AM');
});

test('term bounds come from the full-term sections of the real data', () => {
  assert.deepEqual(bounds, { start: '2027-01-19', end: '2027-05-21' });
});

test('dates: none for full term, "Starts" for a late start to the end, a range with weeks otherwise', () => {
  assert.equal(formatSectionDates(bySection('31855').section, bounds), null); // ENGL C1000, full term
  assert.equal(formatSectionDates(bySection('32524').section, bounds), 'Starts Feb 9'); // PHIL 11 (results.png)
  assert.equal(formatSectionDates(bySection('31251').section, bounds), 'Starts Feb 16'); // SOC 1 (search.png)
  assert.equal(formatSectionDates(bySection('31812').section, bounds), 'Feb 22 – May 21 · 13 weeks'); // NRM 84 (rows.png)
  assert.equal(formatSectionDates(bySection('31698').section, bounds), 'Feb 22 – Mar 19 · 4 weeks'); // AJ 353
  assert.equal(formatSectionDates(bySection('32240').section, bounds), 'Jan 19 – Mar 21 · 9 weeks'); // ADED 731.3
  // Ending in finals week (May 28) is still full term.
  assert.equal(formatSectionDates({ startDate: '2027-01-19', endDate: '2027-05-28' }, bounds), null);
  // The spec's 8-week example.
  assert.equal(formatSectionDates({ startDate: '2027-03-29', endDate: '2027-05-21' }, bounds), 'Mar 29 – May 21 · 8 weeks');
  // Starting before the term (winter intersession) is a range, not "Starts".
  assert.equal(formatSectionDates({ startDate: '2026-12-19', endDate: '2027-05-28' }, bounds), 'Dec 19 – May 28 · 23 weeks');
  assert.equal(formatSectionDates({ startDate: '2027-03-27', endDate: '2027-03-27' }, bounds), 'Mar 27');
});

test('weeks and short dates read calendar dates without time zone drift', () => {
  assert.equal(weeksBetween('2027-03-29', '2027-05-21'), 8);
  assert.equal(weeksBetween('2027-01-19', '2027-01-19'), 1);
  assert.equal(formatShortDate('2027-02-08'), 'Feb 8');
  assert.equal(formatShortDate('2027-01-01'), 'Jan 1');
});

test('every section in the real data gets a date line or none, never a crash', () => {
  let shown = 0;
  for (const c of term.courses) {
    for (const s of c.sections) {
      const line = formatSectionDates(s, bounds);
      if (line) {
        shown++;
        assert.match(line, /^(Starts [A-Z][a-z]{2} \d+|[A-Z][a-z]{2} \d+( – [A-Z][a-z]{2} \d+ · \d+ weeks?)?)$/);
      }
    }
  }
  assert.ok(shown > 400 && shown < 1000, `date lines on ${shown} sections`);
});

test('headline: in person, one pattern (results.png)', () => {
  assert.deepEqual(headline('31855'), ['Tue & Thu · 5:00–6:50 PM']);
});

test('headline: online live and online self-paced', () => {
  assert.deepEqual(headline('32161'), ['Online, live · Tue & Thu · 5:00–6:50 PM']); // ITAL 2
  assert.deepEqual(headline('31856'), ['Online, self-paced']); // ENGL C1000 online
});

test('headline: hybrid adds "plus self-paced online work" (search.png)', () => {
  assert.deepEqual(headline('31232'), ['Hybrid · Tue · 9:00–10:15 AM', 'plus self-paced online work']);
});

test('headline: two patterns each name their kind, earliest first (rows.png BIO 10)', () => {
  assert.deepEqual(headline('31129'), ['Lab · Mon & Wed · 8:30–10:20 AM', 'Class · Mon & Wed · 11:00 AM–12:15 PM']);
});

test('headline: linked lecture and lab say which is which (rows.png CHEM 12B)', () => {
  assert.deepEqual(headline('31296'), ['Lecture · Mon & Wed · 9:00–10:15 AM']);
  assert.deepEqual(headline('31354'), ['Lab · Tue & Thu · 9:00–11:50 AM']);
});

test('headline: one-day meetings are listed by date, not as a weekly day (rows.png NRM 84)', () => {
  assert.deepEqual(headline('31812'), [
    'Hybrid · Lab · Thu · 9:00–11:50 AM',
    'plus self-paced online work',
    'Field trips · Sat Mar 6 and Sat May 8, 9:00 AM–4:50 PM',
  ]);
});

test('headline: arranged times and weekday runs with two time blocks (rows.png)', () => {
  assert.deepEqual(headline('31781'), ['Times arranged with the instructor']); // AGRI 56
  assert.deepEqual(headline('31698'), ['Mon–Fri · 8:00–11:50 AM and 1:00–4:50 PM']); // AJ 353
});

test('headline: cards cap weekly patterns at 2 and count the rest', () => {
  let found = null;
  for (const c of term.courses) for (const s of c.sections) if (!found && sectionHeadline(s).lines.length >= 4 && s.meetings.filter((m) => m.start).length >= 4) found = s;
  assert.ok(found, 'a section with 4+ meeting patterns exists');
  const capped = sectionHeadline(found, { maxTimed: 2 });
  assert.ok(capped.moreTimes >= 1);
  assert.ok(capped.lines.length < sectionHeadline(found).lines.length);
});

test('every real section gets a non-empty headline', () => {
  for (const c of term.courses) {
    for (const s of c.sections) {
      const { lines } = sectionHeadline(s, { maxTimed: 2 });
      assert.ok(lines.length > 0 && lines.every((l) => l && !l.includes('undefined') && !l.includes('null')), `${c.id} ${s.crn}`);
    }
  }
});

test('detail line: format and place, instructors, Staff, room TBA', () => {
  assert.equal(sectionDetailLine(bySection('31855').section), 'In person · Emeritus Hall 1610, Santa Rosa · Karen Walker');
  assert.equal(sectionDetailLine(bySection('31232').section), 'Emeritus Hall 1691, Santa Rosa · Noelle LaVoie'); // hybrid
  assert.equal(sectionDetailLine(bySection('32161').section), 'Meets online at set times · Melissa Demos');
  // Made-up: instructors get assigned as the term nears, so no real section stays "Staff".
  assert.equal(sectionDetailLine({ ...bySection('32240').section, instructors: null }), 'In person · Roseland, room TBA · Staff');
  assert.equal(sectionDetailLine(bySection('31781').section), 'In person · Shone Farm · George Sellu');
  assert.equal(
    sectionDetailLine(bySection('31129').section),
    'In person · Call Building PC657 and Carole L Ellis Hall PC313, Petaluma · Steven Kessler',
  );
  assert.equal(formatInstructors(['Potter, Steven', 'Ruge, Peggy', 'Carrancho, Tony']), 'Steven Potter, Peggy Ruge and Tony Carrancho');
  assert.equal(formatInstructors(null), 'Staff');
});

test('detail line names a full waitlist (or no waitlist) on full sections', () => {
  const full = term.courses.flatMap((c) => c.sections).filter((s) => s.status === 'full');
  for (const s of full) assert.match(sectionDetailLine(s), /(waitlist full|no waitlist)$/);
});

test('seats: open with count, "left" at 10 or fewer, waitlist with people waiting, full', () => {
  // Made-up seat numbers: the real ones change with every data refresh.
  assert.equal(seatText({ status: 'open', seats: { available: 23 } }), 'Open · 23 seats');
  assert.equal(seatText({ status: 'open', seats: { available: 4 } }), 'Open · 4 seats left');
  assert.equal(seatText({ status: 'waitlist', seats: { waitCount: 3 } }), 'Waitlist · 3 waiting');
  assert.equal(seatText({ status: 'open', seats: { available: 1 } }), 'Open · 1 seat left');
  assert.equal(seatText({ status: 'waitlist', seats: { waitCount: 0 } }), 'Waitlist · no one waiting yet');
  assert.deepEqual(seatStatus({ status: 'full', seats: { available: -17 } }), { tone: 'full', label: 'Full', detail: null });
});

test('tags: textbook cost and Spanish, in words', () => {
  assert.deepEqual(sectionTags(bySection('32161').section), ['Zero textbook cost']);
  assert.deepEqual(sectionTags({ textbookCost: 'low', spanish: true }), ['Low textbook cost', 'Taught in Spanish']);
  assert.deepEqual(sectionTags({ textbookCost: null, spanish: false }), []);
});

test('course lines: units, transfer, Cal-GETC tags, simple prerequisites', () => {
  assert.equal(formatUnits(course('ENGL C1000')), '4 units');
  assert.equal(formatUnits(course('AGRI 56')), '2–4 units');
  assert.equal(formatUnits(course('ADED 731.3')), 'Noncredit · free');
  assert.equal(formatUnits(course('CHEM 12B')), '5 units'); // labs carry 0 units; the lecture's count
  assert.equal(formatUnits({ units: { min: 0.5, max: 1.5 } }), '0.5–1.5 units');
  assert.equal(formatUnits({ units: { min: 1, max: 1 } }), '1 unit');
  assert.equal(formatTransfer(course('ENGL C1000')), 'Transfers to UC and CSU');
  assert.equal(formatTransfer(course('AGRI 56')), 'Transfers to CSU');
  assert.equal(formatTransfer(course('AJ 353')), null);
  assert.deepEqual(geTags(course('ENGL C1000')), ['Cal-GETC 1A · English composition']);
  assert.deepEqual(geTags(course('PSYC C1000')), ['Cal-GETC 4 · Social and behavioral sciences']);
  assert.deepEqual(geTags({ ge: ['CalGETC Area 2'] }), ['Cal-GETC 2 · Math']);
  assert.equal(prereqSummary(course('ITAL 2')), 'Requires ITAL 1');
  assert.equal(prereqSummary(course('CHEM 12B')), 'Requires CHEM 12A');
  assert.equal(prereqSummary(course('MATH 25')), null); // several routes: detail page only
  assert.equal(prereqSummary(course('PHIL 11')), null); // none
});

test('sections sort by start time, then day, with no-set-time sections last', () => {
  const sorted = [...course('PSYC C1000').sections].sort(compareSections);
  const firstUntimed = sorted.findIndex((s) => s.noSetTime);
  assert.ok(firstUntimed > 0);
  assert.ok(sorted.slice(firstUntimed).every((s) => s.noSetTime || !s.meetings.some((m) => m.start)));
  assert.equal(headline(sorted[0].crn)[0].includes('AM'), true);
});

test('headline: a class that meets only on one day shows that day, two blocks joined (ADED 730)', () => {
  const s = term.courses.find((c) => c.id === 'ADED 730').sections.find((x) => x.crn === '32237');
  assert.deepEqual(sectionHeadline(s).lines, ['One-day meeting · Sat Apr 10, 8:00–11:50 AM and 12:30–4:20 PM']);
  assert.equal(formatSectionDates(s, bounds), null);
  assert.match(sectionDetailLine(s), /^In person · Santa Rosa, room TBA · /);
});

test('section units: fixed, variable ranges, linked lecture and lab, noncredit', () => {
  assert.equal(formatSectionUnits(bySection('31297').section), '3 units'); // CHEM 3A
  assert.equal(formatSectionUnits(bySection('31296').section), '5 units'); // CHEM 12B lecture, Banner "0–5"
  assert.equal(formatSectionUnits(bySection('31354').section), 'Lab, units counted with the lecture'); // CHEM 12B lab
  assert.equal(formatSectionUnits(bySection('31766').section), '1–3 units'); // AGRI 98 directed study
  assert.equal(formatSectionUnits(bySection('30072').section), '0.5–8 units'); // AGRI 99I work experience
  assert.equal(formatSectionUnits({ units: { min: 0, max: 0 } }), 'Noncredit, no units');
  assert.equal(formatSectionUnits({ units: { min: 1, max: 1 } }), '1 unit');
  assert.equal(formatSectionUnits({}), null);
  // Every section in the real data says something.
  for (const c of term.courses) for (const s of c.sections) assert.ok(formatSectionUnits(s), `${c.id} ${s.crn}`);
});

// Time-first rows (design/refresh). Made-up sections shaped like CRN 31777 and 32306, so the tests
// don't move with each data refresh.
const meeting = (days, start, end, extra = {}) => ({ days, start, end, building: 'Dutton Pavilion', room: 'CFPAV2', type: 'Class', live: null, byArrangement: false, ...extra });
const made = (meetings, extra = {}) => ({ crn: '99999', format: 'in-person', campus: 'Shone Farm', instructors: null, meetings, oneDayMeetings: [], timesArranged: false, ...extra });

test('day blocks: names joined with a dot, runs of three or more collapse', () => {
  assert.equal(formatDayBlock(['W', 'M']), 'Mon · Wed');
  assert.equal(formatDayBlock(['M', 'T', 'W', 'R', 'F']), 'Mon–Fri');
  assert.equal(formatDayBlock(['S']), 'Sat');
});

test('time blocks: one per pattern and time, in weekday order, not start-time order', () => {
  const s = made([meeting(['W'], '09:00', '12:15'), meeting(['T'], '18:00', '20:50')]);
  const { blocks, format, untimed } = sectionTimeBlocks(s);
  assert.deepEqual(blocks.map((b) => [b.start, b.end, b.days]), [['6:00 PM', 'to 8:50 PM', 'Tue'], ['9:00 AM', 'to 12:15 PM', 'Wed']]);
  assert.equal(format, 'In person');
  assert.equal(untimed, null);
});

test('time blocks: two times on the same day are two blocks; weekends are plain day names', () => {
  const s = made([meeting(['S'], '12:00', '16:20'), meeting(['S'], '09:00', '11:50')]);
  assert.deepEqual(sectionTimeBlocks(s).blocks.map((b) => `${b.start} ${b.days}`), ['9:00 AM Sat', '12:00 PM Sat']);
});

test('time blocks: maxTimed caps the blocks and counts the rest', () => {
  const s = made([meeting(['M'], '09:00', '10:00'), meeting(['T'], '09:00', '10:00'), meeting(['F'], '09:00', '10:00')]);
  const r = sectionTimeBlocks(s, { maxTimed: 2 });
  assert.equal(r.blocks.length, 2);
  assert.equal(r.moreTimes, 1);
});

test('time blocks: no weekly times put the words in the time column; hybrid keeps its plus line', () => {
  const online = made([{ days: [], start: null, end: null, building: 'Online', type: 'Class' }], { format: 'online' });
  assert.equal(sectionTimeBlocks(online).untimed, 'Self-paced');
  assert.equal(sectionTimeBlocks(online).format, 'Online');
  assert.equal(sectionTimeBlocks(online).noTimes, 'No set meeting times');
  const hybrid = made([meeting(['T'], '09:00', '10:15'), { days: [], start: null, end: null, building: 'Online', type: 'Class' }], { format: 'hybrid' });
  const h = sectionTimeBlocks(hybrid);
  assert.equal(h.format, 'Hybrid');
  assert.deepEqual(h.plus, ['plus self-paced online work']);
});

test('place line leaves "In person" to the format line', () => {
  assert.equal(formatPlaceLine(made([meeting(['T'], '18:00', '20:50')])), 'Dutton Pavilion CFPAV2, Shone Farm');
});
