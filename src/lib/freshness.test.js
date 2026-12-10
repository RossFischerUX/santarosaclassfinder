import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ageParts, isStale, updateParts } from './freshness.js';
import en from '../strings/en.js';

const H = 3600 * 1000;
const at = Date.parse('2026-12-10T14:17:00Z'); // 6:17 AM PST, Thursday Dec 10
const iso = new Date(at).toISOString();

test('age reads in minutes under an hour, hours under a day, then days', () => {
  assert.deepEqual(ageParts(iso, at + 20 * 1000), { unit: 'min', n: 1 });
  assert.deepEqual(ageParts(iso, at + 59 * 60 * 1000), { unit: 'min', n: 59 });
  assert.deepEqual(ageParts(iso, at + 2.5 * H), { unit: 'h', n: 2 });
  assert.deepEqual(ageParts(iso, at + 23.99 * H), { unit: 'h', n: 23 });
  assert.deepEqual(ageParts(iso, at + 50 * H), { unit: 'day', n: 2 });
  assert.equal(en.results.seatsAsOf(ageParts(iso, at + 2 * H)), 'Seats as of 2 h ago');
  assert.equal(en.results.seatsAsOf(ageParts(iso, at + 25 * H)), 'Seats as of 1 day ago');
});

test('stale only when over 24 hours old', () => {
  assert.equal(isStale(iso, at + 23 * H), false);
  assert.equal(isStale(iso, at + 24 * H), false);
  assert.equal(isStale(iso, at + 24 * H + 1000), true);
});

test('a clock slightly behind the server never shows a negative age', () => {
  assert.deepEqual(ageParts(iso, at - 5 * 60 * 1000), { unit: 'min', n: 1 });
  assert.equal(isStale(iso, at - H), false);
});

test('update time is described in Pacific time, by calendar day', () => {
  assert.deepEqual(updateParts(iso, at + 2 * H).when, 'today');
  assert.equal(updateParts(iso, at).time, '6:17 AM');
  // 11:30 PM Pacific the same day is still "today"; 12:30 AM the next day is "yesterday".
  assert.equal(updateParts(iso, Date.parse('2026-12-11T07:30:00Z')).when, 'today');
  assert.equal(updateParts(iso, Date.parse('2026-12-11T08:30:00Z')).when, 'yesterday');
  const twoDays = updateParts(iso, at + 50 * H);
  assert.equal(twoDays.when, 'weekday');
  assert.equal(twoDays.weekday, 'Thursday');
  assert.equal(updateParts(iso, at + 8 * 24 * H).when, 'date');
});

test('footer and banner sentences', () => {
  assert.equal(
    en.footer.dataSource(updateParts(iso, at + H)),
    'Class data comes from SRJC’s public schedule and was last updated today at 6:17 AM.',
  );
  assert.equal(
    en.stale.body(updateParts(iso, at + 50 * H)),
    'Last updated Thursday at 6:17 AM. Check Bear Cub Hub before you register.',
  );
  assert.equal(en.results.counts({ courses: 985, sections: 2316 }), '985 courses · 2,316 sections');
  assert.equal(en.results.counts({ courses: 1, sections: 1 }), '1 course · 1 section');
});
