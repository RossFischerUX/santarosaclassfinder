import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  addItems, buildShareHash, conflictMap, emptyStore, findConflicts, itemsFor, layoutDay, makeItem, meetingBlocks,
  overlapPhrase, overlapsBetween, parseShareHash, parseStore, refreshSnapshots, removalGroup, removeCrns, removeWithUndo,
  groupCrowded, restoreItems, sameCrns, saveGroup, sectionChange, shortlistCount, unitsTotal, weekBlocks, weekFrame, weekRows, wouldOverlap,
} from './shortlist.js';
import { termBounds } from './format.js';

const term = JSON.parse(readFileSync(new URL('../../data/202730.json', import.meta.url)));
const byCrn = new Map();
for (const c of term.courses) for (const s of c.sections) byCrn.set(s.crn, { course: c, section: s });
const entry = (crn) => ({ crn, code: byCrn.get(crn).course.id, section: byCrn.get(crn).section });
const item = (crn) => makeItem(byCrn.get(crn).course, byCrn.get(crn).section, 1);
const T = '202730';

test('store: add (no duplicates), remove, undo puts items back in place, bad JSON is an empty list', () => {
  let s = addItems(emptyStore(), T, [item('31855'), item('31487'), item('31442')]);
  s = addItems(s, T, [item('31855')]);
  assert.deepEqual(itemsFor(s, T).map((x) => x.crn), ['31855', '31487', '31442']);
  const { store, removed } = removeWithUndo(s, T, ['31487']);
  assert.deepEqual(itemsFor(store, T).map((x) => x.crn), ['31855', '31442']);
  assert.deepEqual(itemsFor(restoreItems(store, T, removed), T).map((x) => x.crn), ['31855', '31487', '31442']);
  assert.deepEqual(removeCrns(s, T, ['31855', '31487', '31442']).terms, {});
  assert.deepEqual(parseStore('{nope'), emptyStore());
  assert.deepEqual(parseStore('{"v":1,"terms":{"202730":[{"crn":"1"}]}}'), emptyStore());
  assert.deepEqual(parseStore(JSON.stringify(s)), s);
});

test('snapshot keeps times and seats but not notes', () => {
  const it = item('31812');
  assert.equal(it.code, 'NRM 84');
  assert.equal(it.snap.sectionNotes, undefined);
  assert.equal(it.snap.oneDayMeetings.length, 2);
});

test('conflicts: ENGL C1000 31855 and MATH 25 31487 overlap Tue & Thu 6:00–6:50 PM for the whole term', () => {
  const list = ['31855', '31487', '31442', '31244'].map(entry);
  const conflicts = findConflicts(list);
  assert.equal(conflicts.length, 1);
  const [c] = conflicts;
  assert.deepEqual([c.a.code, c.b.code], ['ENGL C1000', 'MATH 25']);
  assert.deepEqual(c.overlaps.map((o) => [o.days, o.start, o.end]), [[['T', 'R'], 18 * 60, 18 * 60 + 50]]);
  assert.equal(overlapPhrase(c.overlaps[0], termBounds(term.courses)), 'Tue & Thu, 6:00–6:50 PM, for the whole term');
  assert.deepEqual(conflictMap(conflicts).get('31487').map((x) => x.code), ['ENGL C1000']);
  assert.equal(conflictMap(conflicts).has('31442'), false);
});

test('conflicts compare dates: two 8-week sections in the same slot, different halves, do not clash', () => {
  const base = { crn: '1', meetings: [{ days: ['M', 'W'], start: '09:00', end: '10:50', startDate: '2027-01-19', endDate: '2027-03-12' }] };
  const second = { crn: '2', meetings: [{ days: ['M', 'W'], start: '09:00', end: '10:50', startDate: '2027-03-22', endDate: '2027-05-21' }] };
  assert.deepEqual(overlapsBetween(base, second), []);
  const overlapping = { crn: '3', meetings: [{ days: ['W'], start: '10:00', end: '11:00', startDate: '2027-03-01', endDate: '2027-05-21' }] };
  const [o] = overlapsBetween(base, overlapping);
  assert.deepEqual([o.days, o.from, o.to], [['W'], '2027-03-01', '2027-03-12']);
  assert.equal(overlapPhrase(o, termBounds(term.courses)), 'Wed, 10:00–10:50 AM, from Mar 1 to Mar 12');
});

test('one-day meetings: NRM 84 field trips are Saturday blocks on their dates', () => {
  const blocks = meetingBlocks(byCrn.get('31812').section);
  assert.deepEqual(blocks.filter((b) => !b.weekly).map((b) => [b.day, b.from]), [['S', '2027-03-06'], ['S', '2027-05-08']]);
  const saturdayClass = { crn: '9', meetings: [{ days: ['S'], start: '10:00', end: '12:00', startDate: '2027-02-01', endDate: '2027-03-31' }] };
  const [o] = overlapsBetween(saturdayClass, byCrn.get('31812').section);
  assert.equal(o.from, '2027-03-06');
  assert.equal(overlapPhrase(o, termBounds(term.courses)), 'on Sat Mar 6, 10:00 AM–12:00 PM');
});

test('would overlap: PHIL 11 32524 (Tue 6–8:50 PM) against saved ENGL C1000 and MATH 25', () => {
  const w = wouldOverlap(byCrn.get('32524').section, ['31855', '31487', '31442'].map(entry));
  assert.deepEqual(w.others.map((x) => x.code), ['ENGL C1000', 'MATH 25']);
  assert.deepEqual(w.days, ['T']);
  assert.equal(wouldOverlap(byCrn.get('31855').section, [entry('31855')]), null);
});

test('linked lecture + lab (CHEM 12B): a lab saves with its lecture; the lecture has no heart; removing either removes both', () => {
  const chem = byCrn.get('31354').course;
  assert.deepEqual(saveGroup(chem.sections, byCrn.get('31354').section).crns, ['31296', '31354']);
  assert.equal(saveGroup(chem.sections, byCrn.get('31296').section).kind, 'lecture-choose');
  assert.equal(saveGroup(byCrn.get('31855').course.sections, byCrn.get('31855').section).kind, 'single');
  // A lecture with exactly one lab shares the pair's heart.
  const pair = [{ crn: 'L', linked: 'A1' }, { crn: 'B', linked: 'B1' }];
  assert.deepEqual(saveGroup(pair, pair[0]), { kind: 'pair', crns: ['L', 'B'], lab: pair[1] });

  const items = ['31296', '31354', '31855'].map(item);
  assert.deepEqual(removalGroup(items, '31354'), ['31296', '31354']);
  assert.deepEqual(removalGroup(items, '31296'), ['31296', '31354']);
  assert.deepEqual(removalGroup(items, '31855'), ['31855']);
  // Two labs of one lecture saved: removing one lab keeps the lecture for the other.
  const two = ['31296', '31354', '31355'].map(item);
  assert.deepEqual(removalGroup(two, '31355'), ['31355']);
  assert.deepEqual(removalGroup(two, '31296'), ['31296', '31354', '31355']);
});

test('units: a linked lab adds nothing; the lecture counts its units', () => {
  assert.deepEqual(unitsTotal(['31855', '31487', '31442', '31244'].map((c) => byCrn.get(c).section)), { min: 15, max: 15 });
  assert.deepEqual(unitsTotal(['31296', '31354'].map((c) => byCrn.get(c).section)), { min: 5, max: 5 });
  // CHEM 3B 32498 isn't linked but Banner still lists it as "0–5": it counts 5, as its row says.
  assert.deepEqual(unitsTotal(['32498', '31855'].map((c) => byCrn.get(c).section)), { min: 9, max: 9 });
});

test('changed since saved: cancelled, new times, or fewer seats', () => {
  const snap = item('31487').snap;
  assert.equal(sectionChange(snap, byCrn.get('31487').section), null);
  assert.deepEqual(sectionChange(snap, undefined), { kind: 'cancelled' });
  const full = { ...byCrn.get('31487').section, status: 'full', seats: { ...snap.seats, waitCount: 3 } };
  assert.deepEqual(sectionChange(snap, full), { kind: 'full', waitCount: 3 });
  const moved = { ...byCrn.get('31487').section, meetings: [{ ...snap.meetings[0], start: '19:00' }] };
  assert.deepEqual(sectionChange(snap, moved), { kind: 'times' });
  // Seats got better: not a change worth telling.
  assert.equal(sectionChange({ ...snap, status: 'waitlist' }, byCrn.get('31487').section), null);
  // Got it: the saved copy catches up.
  const s = addItems(emptyStore(), T, [{ ...item('31487'), snap: { ...snap, status: 'open' } }]);
  const refreshed = refreshSnapshots(s, T, new Map([['31487', full]]));
  assert.equal(itemsFor(refreshed, T)[0].snap.status, 'full');
});

test('share hash: build and parse; junk is ignored', () => {
  assert.equal(buildShareHash('202730', ['31812', '30455']), '#term=202730&crns=31812,30455');
  assert.deepEqual(parseShareHash('#term=202730&crns=31812,30455,31812'), { term: '202730', crns: ['31812', '30455'] });
  assert.deepEqual(parseShareHash('#term=202730&crns=31812,<script>,1'), { term: '202730', crns: ['31812'] });
  assert.equal(parseShareHash('#results'), null);
  assert.equal(parseShareHash('#term=2027&crns=31812'), null);
  assert.equal(buildShareHash('202730', []), '');
  assert.ok(sameCrns(['1', '2'], ['2', '1']));
  assert.ok(!sameCrns(['1', '2'], ['1']));
});

test('week frame: whole hours, at least 4, weekend columns only when needed', () => {
  const blocks = ['31855', '31487', '31442'].map((c) => meetingBlocks(byCrn.get(c).section));
  assert.deepEqual(weekFrame(blocks), { days: ['M', 'T', 'W', 'R', 'F'], startHour: 17, endHour: 21 });
  const weekend = weekFrame([meetingBlocks(byCrn.get('31812').section)]);
  assert.deepEqual(weekend.days, ['M', 'T', 'W', 'R', 'F', 'S']);
  assert.deepEqual([weekend.startHour, weekend.endHour], [9, 17]);
});

test('day layout: overlapping blocks sit side by side', () => {
  const out = layoutDay([{ id: 'a', start: 1020, end: 1130 }, { id: 'b', start: 1080, end: 1190 }, { id: 'c', start: 1200, end: 1260 }]);
  assert.deepEqual(out.map((b) => [b.id, b.lane, b.lanes]), [['a', 0, 2], ['b', 1, 2], ['c', 0, 1]]);
});

test('week blocks: ENGL and MATH amber on Tue and Thu, STAT plain on Mon and Wed', () => {
  const blocks = weekBlocks(['31855', '31487', '31442', '31244'].map(entry));
  const show = blocks.map((b) => `${b.code} ${b.day}${b.conflict ? ' !' : ''}`);
  assert.deepEqual(show.sort(), ['ENGL C1000 R !', 'ENGL C1000 T !', 'MATH 25 R !', 'MATH 25 T !', 'STAT C1000 M', 'STAT C1000 W']);
});

test('week rows: 3+ empty hours fold into one band (CHEM 12B mornings and STAT C1000 evenings)', () => {
  const blocks = weekBlocks(['31296', '31354', '31442'].map(entry));
  const frame = weekFrame([blocks]);
  assert.deepEqual([frame.startHour, frame.endHour], [9, 20]);
  const { rows, height, y } = weekRows(frame, blocks);
  assert.deepEqual(rows.map((r) => (r.kind === 'fold' ? `${r.from}-${r.to}` : r.hour)), [9, 10, 11, '12-18', 18, 19]);
  assert.equal(height, 5.5);
  assert.equal(y(18 * 60), 3.5);
  assert.equal(y(9 * 60 + 30), 0.5);
});

test('compact week: a clashing pair is one amber block naming both courses; others keep lanes', async () => {
  const { layoutDayCompact } = await import('./shortlist.js');
  const blocks = weekBlocks(['31855', '31487', '31442'].map(entry)).filter((b) => b.day === 'T');
  const out = layoutDayCompact(blocks);
  assert.equal(out.length, 1);
  assert.deepEqual(out[0].codes, [entry('31855').code, entry('31487').code].sort());
  assert.ok(out[0].codes.every((c) => /^[A-Z]+ \S+$/.test(c)), 'subject and number');
  assert.equal(out[0].conflict, true);
  assert.equal(out[0].start, 17 * 60);
  assert.equal(out[0].end, 19 * 60 + 50);
  const mon = layoutDayCompact(weekBlocks(['31855', '31487', '31442'].map(entry)).filter((b) => b.day === 'M'));
  assert.deepEqual(mon.map((b) => [b.codes, b.conflict, b.lanes]), [[[entry('31442').code], false, 1]]);
});

test('one count everywhere: a linked lecture and lab are two sections; a cancelled section is not counted', () => {
  const items = [item('31296'), item('31354'), item('31297'), { ...item('31297'), crn: '99999' }];
  assert.equal(shortlistCount(items, byCrn), 3); // CHEM 12B lecture + lab, CHEM 3A; 99999 isn't in the schedule
  assert.equal(shortlistCount(items, null), 4); // data not loaded yet: every saved item
  assert.equal(shortlistCount([], byCrn), 0);
});

test('phone week: 3 overlapping classes become one group block; 2 only when the column is too narrow', () => {
  const b = (crn, code, start, end, conflict = true) => ({ crn, code, day: 'T', start, end, conflict });
  const three = [b('1', 'A 1', 540, 600), b('2', 'B 2', 560, 650), b('3', 'C 3', 570, 610), b('4', 'D 4', 720, 770, false)];
  const out = groupCrowded(three);
  assert.equal(out.length, 2);
  assert.deepEqual(
    { ...out[0] },
    { group: true, crns: ['1', '2', '3'], codes: ['A 1', 'B 2', 'C 3'], start: 540, end: 650, conflict: true, count: 3, lane: 0, lanes: 1 },
  );
  assert.equal(out[1].crn, '4');
  const two = [b('1', 'A 1', 540, 600), b('2', 'B 2', 560, 650)];
  assert.equal(groupCrowded(two).length, 2); // wide enough: side by side, as before
  assert.equal(groupCrowded(two, { tooNarrow: () => true })[0].count, 2);
  // Real data: ENGL C1000 and MATH 25 clash on Tue and Thu; on a narrow column each day is one group.
  const blocks = weekBlocks([entry('31855'), entry('31487')]).filter((x) => x.day === 'T');
  const g = groupCrowded(blocks, { tooNarrow: () => true });
  assert.equal(g.length, 1);
  assert.equal(g[0].start, 17 * 60);
  assert.equal(g[0].end, 19 * 60 + 50);
});
