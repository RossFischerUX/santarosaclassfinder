// Tests for build task 1: data script fixes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeSection, normalizeTerm, splitDescription, RENUMBERED } from '../lib/normalize.mjs';
import { cleanPrereq, htmlToText } from '../lib/banner.mjs';
import { decodeEntities } from '../lib/text.mjs';
import { planTerms, hasEnded, hasStarted, isPast, pacificToday } from '../lib/terms.mjs';
import * as fx from './fixtures/sections.mjs';
import * as dx from './fixtures/details.mjs';

const term = (rows, details = {}) =>
  normalizeTerm(rows, { term: '202730', termDescription: 'Spring 2027', details });
const course = (t, id) => t.courses.find((c) => c.id === id);

test('course numbers use Banner courseDisplay, with the C prefix', () => {
  const t = term([fx.renumbered, fx.notRenumbered]);
  const engl = course(t, 'ENGL C1000');
  assert.ok(engl, 'ENGL C1000 exists');
  assert.equal(engl.number, 'C1000');
  assert.equal(course(t, 'ENGL 1000'), undefined);
  assert.equal(course(t, 'AJ 21').number, '21');
  // Rows without courseDisplay fall back to courseNumber.
  assert.ok(course(term([fx.inPerson]), 'AJ 21'));
});

test('renumbered courses carry their old code', () => {
  const t = term([fx.renumbered, fx.notRenumbered]);
  assert.equal(course(t, 'ENGL C1000').oldCode, 'ENGL 1A');
  assert.equal(course(t, 'AJ 21').oldCode, null);
  assert.equal(Object.keys(RENUMBERED).length, 13);
  assert.equal(RENUMBERED['STAT C1000'], 'MATH 15');
  assert.equal(RENUMBERED['ARTH C1200'], 'ART 2.2');
});

test('one-day meetings are separate from weekly meetings', () => {
  const s = normalizeSection(fx.nrm84);
  assert.equal(s.meetings.length, 2, 'lab + online lecture');
  assert.ok(s.meetings.every((m) => m.startDate !== m.endDate));
  assert.ok(!s.meetings.some((m) => m.days.includes('S')), 'field trips do not make it a Saturday class');
  assert.deepEqual(
    s.oneDayMeetings.map((m) => [m.date, m.start, m.end, m.building]),
    [
      ['2027-03-06', '09:00', '16:50', 'Field Excursion'],
      ['2027-05-08', '09:00', '16:50', 'Field Excursion'],
    ],
  );
  assert.equal(s.startDate, '2027-02-22');
  assert.equal(s.endDate, '2027-05-21');
  assert.deepEqual(normalizeSection(fx.inPerson).oneDayMeetings, []);
});

test('duplicate meeting rows are merged', () => {
  assert.equal(normalizeSection(fx.duplicateMeetings).meetings.length, 1);
});

test('description splits into description, SRJC notes, recommended prep and section notes', () => {
  assert.deepEqual(splitDescription(dx.englC1000.description), {
    description: 'In this course, students receive instruction in academic reading and writing.',
    srjcNotes: 'Additionally, at SRJC, students will compose primarily argumentative and analytical writing.',
    recommendedPrep: null,
    sectionNotes: null,
  });
  assert.deepEqual(splitDescription(dx.psycC1000.description), {
    description: 'This course is an introduction to psychology.',
    srjcNotes: 'Additionally at SRJC, topics will be covered using variety of methods.',
    recommendedPrep: 'Eligibility for college-level writing (ENGL C1000 or equivalent)',
    sectionNotes: 'This is a regular start, short term section that has no scheduled meetings.',
  });
  const n = splitDescription(dx.nrm84.description);
  assert.equal(n.description, 'Introduction to the study of fish and wildlife conservation.');
  assert.equal(n.recommendedPrep, 'Eligibility for ENGL 100 OR EMLS 100 (formerly ESL 100).');
  assert.match(n.sectionNotes, /^Lab portion/);
  assert.equal(n.srjcNotes, null);
  assert.equal(splitDescription(dx.withEntities.description).recommendedPrep, 'Eligibility for ENGL C1000 or EMLS 10.');
  assert.deepEqual(splitDescription(null), { description: null, srjcNotes: null, recommendedPrep: null, sectionNotes: null });
});

test('section notes go only on the section they were fetched for', () => {
  const other = { ...fx.nrm84, courseReferenceNumber: '31813', sequenceNumber: '02' };
  const c = course(term([other, fx.nrm84], { 'NRM 84': dx.nrm84 }), 'NRM 84');
  assert.equal(c.description, 'Introduction to the study of fish and wildlife conservation.');
  assert.equal(c.recommendedPrep, 'Eligibility for ENGL 100 OR EMLS 100 (formerly ESL 100).');
  const byCrn = Object.fromEntries(c.sections.map((s) => [s.crn, s]));
  assert.match(byCrn['31812'].sectionNotes, /^Lab portion/);
  assert.equal(byCrn['31813'].sectionNotes, undefined);
  // Older cache entries have no crn: notes go to the first row Banner returned for the course.
  const old = course(term([fx.nrm84, other], { 'NRM 84': { ...dx.nrm84, crn: undefined } }), 'NRM 84');
  assert.ok(old.sections.find((s) => s.crn === '31812').sectionNotes);
});

test('"no prerequisite" sentences become null (shown as "None")', () => {
  assert.equal(cleanPrereq(dx.psycC1000.prerequisites), null);
  assert.equal(cleanPrereq(dx.withEntities.prerequisites), null);
  assert.equal(cleanPrereq(dx.englC1000.prerequisites), dx.englC1000.prerequisites);
  const t = term([fx.renumbered], { 'ENGL 1000': dx.psycC1000 });
  assert.equal(course(t, 'ENGL C1000').prerequisites, null);
});

test('no instructor is null (shown as "Staff"); Banner placeholders are not names', () => {
  assert.equal(normalizeSection(fx.noInstructor).instructors, null);
  assert.equal(normalizeSection(fx.placeholderInstructor).instructors, null);
  // Empty per-meeting faculty lists ("Instructor not available") don't hide the section's instructor.
  assert.deepEqual(normalizeSection(fx.nrm84).instructors, ['Walla-Murphy, Meghan']);
});

test('HTML entities are decoded in titles, names and text', () => {
  assert.equal(decodeEntities('Men&#39;s &amp; Women&rsquo;s &ndash; Espa&ntilde;ol &#x27;x&#x27; &bogus;'), "Men's & Women’s – Español 'x' &bogus;");
  const t = term([fx.entityTitle, fx.entityTitle2], { 'AGBU 151A': dx.withEntities });
  const agbu = course(t, 'AGBU 151A');
  assert.equal(agbu.title, 'Agriculture Leadership & Mentor Training Level 1');
  assert.equal(course(t, 'ATHL 11').title, "Men's Varsity Baseball");
  assert.deepEqual(agbu.sections[0].instructors, ["O'Brien, Pat"]);
  assert.equal(agbu.description, 'Bust through writer’s block.');
  assert.equal(htmlToText('<p>mise-en-sc&egrave;ne &sect; 5192</p>'), 'mise-en-scène § 5192');
});

test('sections with times arranged with the instructor are flagged', () => {
  const a = normalizeSection(fx.arranged);
  assert.equal(a.timesArranged, true);
  assert.equal(a.noSetTime, true);
  assert.equal(normalizeSection(fx.timedPlusArranged).timesArranged, false);
  assert.equal(normalizeSection(fx.onlineSelfPaced).timesArranged, false, 'self-paced online is not arranged');
  assert.equal(normalizeSection(fx.inPerson).timesArranged, false);
});

test('terms that have ended are skipped; --term fetches any term', () => {
  const allTerms = [
    { code: '202730', description: 'Spring 2027' },
    { code: '202670', description: 'Fall 2026' },
    { code: '202650', description: 'Summer 2026 (View Only)' },
  ];
  const prior = { terms: [{ code: '202730', lastClassDate: '2027-05-21' }], ended: [{ code: '202670', lastClassDate: '2026-12-18' }] };
  const codes = (p) => ({ fetch: p.fetch.map((t) => t.code), skipped: p.skipped.map((t) => t.code) });

  assert.deepEqual(codes(planTerms({ allTerms, prior, today: '2026-12-10' })), { fetch: ['202730', '202670'], skipped: [] });
  assert.deepEqual(codes(planTerms({ allTerms, prior, today: '2026-12-19' })), { fetch: ['202730'], skipped: ['202670'] });
  assert.deepEqual(codes(planTerms({ allTerms, prior: {}, today: '2026-12-19' })), { fetch: ['202730', '202670'], skipped: [] }, 'unknown dates: fetch to find out');
  assert.deepEqual(codes(planTerms({ allTerms, prior, today: '2026-12-19', termCode: '202670' })), { fetch: ['202670'], skipped: [] });
  assert.deepEqual(codes(planTerms({ allTerms, prior, today: '2026-12-19', termCode: '202650' })), { fetch: ['202650'], skipped: [] });

  assert.equal(hasEnded('2026-12-18', '2026-12-18'), false, 'the last day still counts');
  assert.equal(hasEnded(null, '2030-01-01'), false);
  assert.equal(pacificToday(new Date('2026-12-11T05:00:00Z')), '2026-12-10', '9 PM Pacific is still the 10th');
  assert.equal(term([fx.nrm84, fx.inPerson]).lastClassDate, '2027-05-21');
});

test('a term under way is skipped once a later term is open', () => {
  const fall = { code: '202670', description: 'Fall 2026' };
  const spring = { code: '202730', description: 'Spring 2027' };
  const summer = { code: '202750', description: 'Summer 2027' };
  const prior = {
    terms: [{ code: '202730', termStartDate: '2027-01-11', lastClassDate: '2027-05-21' }],
    ended: [{ code: '202670', termStartDate: '2026-08-17', lastClassDate: '2026-12-18' }],
  };
  const codes = (p) => ({ fetch: p.fetch.map((t) => t.code), skipped: p.skipped.map((t) => t.code) });

  assert.deepEqual(codes(planTerms({ allTerms: [spring, fall], prior, today: '2026-12-10' })), { fetch: ['202730'], skipped: ['202670'] });
  assert.deepEqual(codes(planTerms({ allTerms: [fall], prior, today: '2026-12-10' })), { fetch: ['202670'], skipped: [] }, 'no later term: keep the current one');
  assert.deepEqual(codes(planTerms({ allTerms: [summer, spring], prior, today: '2027-02-01' })), { fetch: ['202750'], skipped: ['202730'] });
  assert.deepEqual(codes(planTerms({ allTerms: [summer, spring], prior, today: '2027-01-10' })), { fetch: ['202750', '202730'], skipped: [] }, 'not started yet');
  assert.deepEqual(codes(planTerms({ allTerms: [spring, fall], prior, today: '2026-12-10', termCode: '202670' })), { fetch: ['202670'], skipped: [] });

  // What the fetch script checks right after a term's section pages, from that term's own dates.
  const fallDates = { termStartDate: '2026-08-17', lastClassDate: '2026-12-18' };
  assert.equal(isPast({ code: '202670', ...fallDates, open: [spring, fall], today: '2026-12-10' }), true);
  assert.equal(isPast({ code: '202670', ...fallDates, open: [fall], today: '2026-12-10' }), false);
  assert.throws(() => isPast({ code: fall, ...fallDates, open: [spring, fall], today: '2026-12-10' }), TypeError);

  assert.equal(hasStarted('2027-01-11', '2027-01-11'), true, 'the first day counts as started');
  assert.equal(hasStarted(null, '2030-01-01'), false);
});

test('a term starts when most of its sections start, not with the few that start early', () => {
  const row = (crn, start) => ({
    ...fx.inPerson,
    courseReferenceNumber: crn,
    meetingsFaculty: fx.inPerson.meetingsFaculty.map((m) => ({ ...m, meetingTime: { ...m.meetingTime, startDate: start } })),
  });
  const t = term([row('1', '12/19/2026'), row('2', '01/19/2027'), row('3', '01/19/2027')]);
  assert.equal(t.termStartDate, '2027-01-19');
});

test('a term found past this run leaves the site list, even with an old entry there', async () => {
  const { mergeTermLists } = await import('../lib/terms.mjs');
  const spring = { code: '202730', description: 'Spring 2027', termStartDate: '2027-01-19', lastClassDate: '2027-05-28', file: '202730.json' };
  const oldFall = { code: '202670', description: 'Fall 2026', firstClassDate: '2026-08-12', lastClassDate: '2026-12-18', file: '202670.json' };
  const fallPast = { code: '202670', description: 'Fall 2026', termStartDate: '2026-08-17', lastClassDate: '2026-12-18' };
  const open = [{ code: '202730' }, { code: '202670' }];
  const codes = (r) => ({ terms: r.terms.map((t) => t.code), past: r.past.map((t) => t.code) });

  const run = mergeTermLists({ index: [spring], past: [fallPast], prior: { terms: [spring, oldFall], past: [] }, singleTerm: false, open, today: '2026-12-10' });
  assert.deepEqual(codes(run), { terms: ['202730'], past: ['202670'] });

  // The next run skips Fall without a request; it stays in past only.
  const next = mergeTermLists({ index: [spring], past: [], prior: run, singleTerm: false, open, today: '2026-12-10' });
  assert.deepEqual(codes(next), { terms: ['202730'], past: ['202670'] });

  // terms.json as the 2026-12-10 run left it: Fall in both lists. The next run fixes it.
  const both = mergeTermLists({ index: [spring], past: [], prior: { terms: [spring, oldFall], past: [fallPast] }, singleTerm: false, open, today: '2026-12-10' });
  assert.deepEqual(codes(both), { terms: ['202730'], past: ['202670'] });

  // --term 202670 brings Fall back to the site list and out of past.
  const fallBack = { ...oldFall, termStartDate: '2026-08-17' };
  const single = mergeTermLists({ index: [fallBack], past: [], prior: next, singleTerm: true, open, today: '2026-12-10' });
  assert.deepEqual(codes(single), { terms: ['202730', '202670'], past: [] });
});
