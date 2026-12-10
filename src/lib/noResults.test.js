import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DEFAULT_FILTERS, FORMATS, applyFilters, termOptions } from './filters.js';
import { defaultOrder, searchCourses, searchIndexFor } from './search.js';
import { activeGroups, explainNoMatches, explainNoResults, rankBlockers, whenPhrase } from './noResults.js';

const term = JSON.parse(readFileSync(new URL('../../data/202730.json', import.meta.url)));
const index = searchIndexFor(term);
const options = termOptions(term.courses);
const all = defaultOrder(term.courses).map((course) => ({ course, topics: [] }));
const F = (over = {}) => ({ ...DEFAULT_FILTERS, ...over });
const search = (topics) => searchCourses(index, topics).main;
const explain = (topics, over) =>
  explainNoResults({ hits: topics.length ? search(topics) : all, allHits: all, filters: F(over), options, topics });

// noresults.png: photography, Tue + Thu, 5 PM or later, open seats, no self-paced online.
const MOCKUP = { days: ['T', 'R'], times: ['evening'], open: true, formats: FORMATS.filter((k) => k !== 'self-paced') };

test('the mockup case really has no results', () => {
  assert.equal(applyFilters(search(['photography']), F(MOCKUP)).totals.sections, 0);
});

test('says what did not match in plain words', () => {
  const r = explain(['photography'], MOCKUP);
  assert.equal(r.kind, 'filters');
  assert.equal(r.heading, 'No sections match all of these');
  assert.equal(r.reason, 'Photography courses don’t fit Tue & Thu evenings this term.');
  assert.equal(r.prompt, 'Try one change:');
});

test('one-change fixes bring classes back, with counts, most first, naming the filter', () => {
  const r = explain(['photography'], MOCKUP);
  const [first, second] = r.fixes;
  assert.equal(first.label, 'Remove “5 PM or later” (Days & times)');
  assert.deepEqual(first.target, { group: 'daytime', option: 'evening' });
  assert.equal(first.detail, 'ART 19, ART 82, ART 83');
  assert.ok(first.courses >= second.courses);
  assert.equal(second.label, 'Include self-paced online (Format)');
  assert.deepEqual(second.target, { group: 'formats', option: 'self-paced' });
  assert.equal(second.detail, 'No set times, so they fit your schedule');
  // Each fix's filters really return what it says.
  for (const fix of r.fixes.filter((x) => x.kind !== 'search')) {
    const got = applyFilters(search(['photography']), fix.filters).totals;
    assert.equal(got.courses, fix.courses, fix.label);
    assert.equal(got.sections, fix.sections, fix.label);
    assert.ok(fix.sections > 0);
  }
});

test('says which removals do not help', () => {
  const r = explain(['photography'], MOCKUP);
  assert.deepEqual(r.noHelp, ['Only Tue, Thu', 'Open seats']);
});

test('dropping the search comes after the fixes that keep it, and keeps the filters', () => {
  const r = explain(['photography'], MOCKUP);
  const last = r.fixes[r.fixes.length - 1];
  assert.equal(last.kind, 'search');
  assert.equal(last.label, 'Search all courses, not just “photography”');
  assert.deepEqual(last.topics, []);
  assert.equal(last.sections, applyFilters(all, F(MOCKUP)).totals.sections);
});

test('ranks the filters by how many sections each removed', () => {
  const b = rankBlockers(search(['photography']), F({ ...MOCKUP, ge: ['cal-getc-1a'] }));
  assert.equal(b[0].group, 'ge');
  for (let i = 1; i < b.length; i++) assert.ok(b[i - 1].removed >= b[i].removed);
  assert.deepEqual(activeGroups(F(MOCKUP)).sort(), ['daytime', 'formats', 'open']);
});

test('names the filter that removed the most when no one filter explains it', () => {
  const over = { spanish: true, ge: ['cal-getc-2'] }; // math taught in Spanish: none this term
  assert.equal(applyFilters(all, F(over)).totals.sections, 0);
  const r = explain([], over);
  assert.match(r.reason, /^No section fits all your filters together\. “Taught in Spanish” rules out the most: [\d,]+ of 2,3\d\d sections\.$/);
  assert.deepEqual(r.fixes.map((x) => x.target), [
    { group: 'ge', option: 'cal-getc-2' },
    { group: 'more', option: 'spanish' },
  ]);
  assert.equal(r.fixes[1].label, 'Remove “Taught in Spanish” (More)');
  // No search, so nothing to drop there.
  assert.ok(r.fixes.every((x) => x.kind !== 'search'));
});

test('several picks in one group: the whole group is one change', () => {
  // Removing one of two campuses narrows (nothing); removing both brings sections back.
  const over = { campuses: ['petaluma', 'shone-farm'], ge: ['cal-getc-1a'], days: ['F'] };
  assert.equal(applyFilters(all, F(over)).totals.sections, 0);
  const r = explain([], over);
  const group = r.fixes.find((x) => x.key === 'group-campuses');
  assert.equal(group.label, 'Remove “Petaluma” and “Shone Farm” (Campus)');
  assert.deepEqual(group.target, { group: 'campuses', option: null });
  assert.ok(group.sections > 0);
  assert.deepEqual(r.noHelp, ['Petaluma', 'Shone Farm']);
});

test('when phrases', () => {
  assert.equal(whenPhrase(F({ days: ['T', 'R'], times: ['evening'] })), 'Tue & Thu evenings');
  assert.equal(whenPhrase(F({ times: ['morning', 'evening'] })), 'mornings or evenings');
  assert.equal(whenPhrase(F({ days: ['M', 'W'] })), 'a Mon & Wed week');
  assert.equal(whenPhrase(F({ days: ['F'], range: { from: 17 * 60 + 30, to: 21 * 60 } })), 'Fri, 5:30–9:00 PM');
});

test('a search that matches nothing: spelling hint and words that do match', () => {
  const r = explainNoMatches({ topics: ['underwater basket weaving'], search });
  assert.equal(r.kind, 'search');
  assert.equal(r.heading, 'No courses match “underwater basket weaving”');
  assert.match(r.hint, /Check the spelling/);
  assert.match(r.hint, /subject/);
  assert.deepEqual(r.fixes.map((x) => x.topics[0]), ['basket']);
  assert.equal(r.fixes[0].label, 'Search for “basket” instead');
  assert.ok(r.fixes[0].courses > 0);
});

test('a one-word search that matches nothing offers no word fixes', () => {
  const r = explainNoMatches({ topics: ['xyzzyq'], search });
  assert.deepEqual(r.fixes, []);
});
