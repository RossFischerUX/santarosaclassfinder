import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeSection, normalizeTerm, hhmm, isoDate } from '../lib/normalize.mjs';
import { htmlToText, cleanPrereq } from '../lib/banner.mjs';
import * as fx from './fixtures/sections.mjs';

test('time and date helpers', () => {
  assert.equal(hhmm('1320'), '13:20');
  assert.equal(hhmm(null), null);
  assert.equal(isoDate('05/19/2027'), '2027-05-19');
  assert.equal(isoDate(''), null);
});

test('in-person section reads as one clear row', () => {
  const s = normalizeSection(fx.inPerson);
  assert.equal(s.format, 'in-person');
  assert.deepEqual(s.meetings[0].days, ['T', 'R']);
  assert.equal(s.meetings[0].start, '10:30');
  assert.equal(s.meetings[0].building, 'Kunde Hall');
  assert.equal(s.noSetTime, false);
  assert.equal(s.onlineTiming, null);
  assert.equal(s.status, 'open');
  assert.equal(s.textbookCost, 'zero');
  assert.deepEqual(s.instructors, ['Anderson, Joseph']);
});

test('online sections: self-paced vs live', () => {
  const a = normalizeSection(fx.onlineSelfPaced);
  assert.equal(a.format, 'online');
  assert.equal(a.noSetTime, true);
  assert.equal(a.onlineTiming, 'self-paced');
  assert.equal(a.status, 'waitlist');

  const b = normalizeSection(fx.onlineLive);
  assert.equal(b.onlineTiming, 'live');
  assert.equal(b.noSetTime, false);
  assert.equal(b.spanish, true);
});

test('hybrid mixes a self-paced online part with a set lab time', () => {
  const s = normalizeSection(fx.hybrid);
  assert.equal(s.format, 'hybrid');
  assert.equal(s.onlineTiming, 'self-paced');
  assert.equal(s.noSetTime, false);
});

test('hyflex is its own format', () => {
  assert.equal(normalizeSection(fx.hyflex).format, 'hyflex');
});

test('course roll-up: GE spelling, transfer, units, noncredit, linked labs', () => {
  const t = normalizeTerm(
    [fx.inPerson, fx.onlineSelfPaced, fx.onlineLive, fx.noncredit, fx.linkedLecture, fx.linkedLab],
    { term: '202730', termDescription: 'Spring 2027', details: { 'AJ 21': { description: 'Intro.', prerequisites: null } } },
  );
  assert.equal(t.counts.sections, 6);
  const byId = Object.fromEntries(t.courses.map((c) => [c.id, c]));

  assert.equal(byId['AJ 21'].sections.length, 2);
  assert.deepEqual(byId['AJ 21'].transfer, ['CSU', 'UC']);
  assert.equal(byId['AJ 21'].description, 'Intro.');
  assert.equal(byId['AJ 21'].sections[0].title, undefined, 'section title dropped when same as course');

  assert.ok(byId['ASL 1'].ge.includes('Cal-GETC Area 3B'), 'CalGETC normalized to Cal-GETC');

  assert.equal(byId['LL 501'].noncredit, true);
  assert.equal(byId['LL 501'].sections[0].status, 'full');

  assert.deepEqual(byId['CHEM 12B'].units, { min: 5, max: 5 });
  assert.equal(byId['CHEM 12B'].noncredit, false);
  assert.equal(byId['CHEM 12B'].sections[1].linked, 'B1');
});

test('Banner HTML fragments become plain text', () => {
  assert.equal(htmlToText('<p>Students will <b>explore</b> biology.</p>'), 'Students will explore biology.');
  assert.equal(
    cleanPrereq('Catalog Prerequisites Degree Works Prerequisites BIO 10 Prerequisite: Completion of intermediate algebra'),
    'BIO 10 Prerequisite: Completion of intermediate algebra',
  );
  assert.equal(cleanPrereq('Catalog Prerequisites No prerequisite information available.'), null);
});
