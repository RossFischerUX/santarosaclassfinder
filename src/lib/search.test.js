import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildSearchIndex, defaultOrder, parseTopics, processTerm, searchCourses, searchIndexFor } from './search.js';

const term = JSON.parse(readFileSync(new URL('../../data/202730.json', import.meta.url)));
const index = buildSearchIndex(term.courses);
const ids = (hits) => hits.map((h) => h.course.id);
const search = (q) => searchCourses(index, parseTopics(q));

test('topics: commas separate, blanks and repeats drop, spacing tidies', () => {
  assert.deepEqual(parseTopics('psychology, sociology'), ['psychology', 'sociology']);
  assert.deepEqual(parseTopics(' us   history ,, Psychology, psychology,'), ['us history', 'Psychology']);
  assert.deepEqual(parseTopics(''), []);
  assert.deepEqual(parseTopics(null), []);
});

test('terms: lowercase, accents stripped, filler words dropped', () => {
  assert.equal(processTerm('Español'), 'espanol');
  assert.equal(processTerm('of'), null);
});

test('the index builds fast enough for a phone (measured on this machine)', () => {
  // Phones run 3–5x slower than a laptop; 250 ms here keeps a phone well under a second.
  assert.ok(index.buildMs < 250, `built in ${index.buildMs.toFixed(1)} ms`);
  console.log(`# search index: ${term.courses.length} courses in ${index.buildMs.toFixed(1)} ms`);
});

test('the index is built once per term object', () => {
  const a = searchIndexFor(term);
  assert.equal(searchIndexFor(term), a);
});

test('old and new course numbers both find the course', () => {
  for (const q of ['engl 1a', 'ENGL 1A', 'engl c1000', 'englc1000', 'engl1a']) {
    assert.equal(search(q).main[0]?.course.id, 'ENGL C1000', q);
  }
  assert.equal(search('psych 1a').main[0].course.id, 'PSYC C1000');
});

test('codes with letters and decimals match exactly', () => {
  assert.equal(search('chem 12b').main[0].course.id, 'CHEM 12B');
  assert.equal(search('aded 731.3').main[0].course.id, 'ADED 731.3');
});

test('commas are OR: each topic adds its courses; cards know which topic they matched', () => {
  const r = search('psychology, sociology');
  const psyc = searchCourses(index, ['psychology']).main.length;
  const soc = searchCourses(index, ['sociology']).main.length;
  assert.equal(r.main.length, psyc + soc); // no course is in both
  assert.deepEqual(r.perTopic, [{ topic: 'psychology', courses: psyc }, { topic: 'sociology', courses: soc }]);
  assert.deepEqual(r.main.find((h) => h.course.id === 'SOC 1').topics, ['sociology']);
  assert.deepEqual(r.main.find((h) => h.course.id === 'PSYC C1000').topics, ['psychology']);
  // In the order typed: psychology courses first.
  assert.ok(r.main[0].course.subject === 'PSYC');
});

test('words within a topic are AND', () => {
  const r = search('us history');
  assert.deepEqual(ids(r.main), ['HIST 20']);
  for (const h of search('intro psychology').main) assert.match(h.course.title, /Intro/);
});

test('description-only matches are kept apart, below title and subject matches (search.png)', () => {
  const r = search('psychology, sociology');
  assert.ok(ids(r.description).includes('KIN 8'));
  for (const h of r.description) assert.ok(!ids(r.main).includes(h.course.id));
  // Descriptions match whole words only: "us" must not find "using".
  assert.ok(search('us history').description.length < 5);
});

test('a subject search lists that subject in catalog order, exact subject first', () => {
  const r = search('math');
  assert.deepEqual(ids(r.main).slice(0, 3), ['MATH 1A', 'MATH 1B', 'MATH 1C']);
  assert.equal(search('english').main[0].course.subject, 'ENGL');
});

test('instructors are searchable by name', () => {
  const r = search('karen walker');
  assert.ok(ids(r.main).includes('ENGL C1000'));
});

test('prefixes work for words of two letters or more', () => {
  assert.ok(ids(search('psych').main).includes('PSYC 5'));
});

test('nothing matching returns empty lists, never a throw', () => {
  const r = search('zzzqqq');
  assert.deepEqual([r.main.length, r.description.length], [0, 0]);
  assert.deepEqual(searchCourses(index, []).main, []);
});

test('default order: subject, then natural course number', () => {
  const sorted = defaultOrder(term.courses);
  assert.equal(sorted.length, term.courses.length);
  const math = sorted.filter((c) => c.subject === 'MATH').map((c) => c.number);
  assert.ok(math.indexOf('1A') < math.indexOf('2'));
  assert.ok(math.indexOf('2') < math.indexOf('25'));
  // Renumbered courses sort by their old number: ENGL C1000 (was ENGL 1A) leads English.
  assert.equal(sorted.find((c) => c.subject === 'ENGL').id, 'ENGL C1000');
  for (let i = 1; i < sorted.length; i++) assert.ok(sorted[i - 1].subject.localeCompare(sorted[i].subject, 'en', { sensitivity: 'base' }) <= 0);
});

test('a search is fast (all topics, both passes)', () => {
  const start = performance.now();
  for (let i = 0; i < 20; i++) search('psychology, sociology, math, art 1');
  const per = (performance.now() - start) / 20;
  assert.ok(per < 30, `${per.toFixed(1)} ms per search`);
});
