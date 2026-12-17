import { test } from 'node:test';
import assert from 'node:assert/strict';
import { onceTracker, pathOnly } from './analytics.js';

test('analytics sends only the path: no search text, no share-link CRNs', () => {
  assert.equal(pathOnly('https://www.santarosaclassfinder.com/?q=psych&days=tue'), 'https://www.santarosaclassfinder.com/');
  assert.equal(pathOnly('https://www.santarosaclassfinder.com/schedule#term=202730&crns=31855'), 'https://www.santarosaclassfinder.com/schedule');
  assert.equal(pathOnly('https://www.santarosaclassfinder.com/course/ENGL%20C1000?time=morning'), 'https://www.santarosaclassfinder.com/course/ENGL%20C1000');
});

test('"Searched" goes once per visit, with only how the search started', () => {
  const sent = [];
  const track = onceTracker((how) => sent.push(how));
  track('filter');
  track('search');
  track('sort');
  assert.deepEqual(sent, ['filter']);
});

test('a failing analytics call never breaks the search', () => {
  const track = onceTracker(() => {
    throw new Error('blocked');
  });
  assert.doesNotThrow(() => track('search'));
});
