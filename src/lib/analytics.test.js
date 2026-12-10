import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pathOnly } from './analytics.js';

test('analytics sends only the path: no search text, no share-link CRNs', () => {
  assert.equal(pathOnly('https://santarosaclassfinder.vercel.app/?q=psych&days=tue'), 'https://santarosaclassfinder.vercel.app/');
  assert.equal(pathOnly('https://santarosaclassfinder.vercel.app/shortlist#term=202730&crns=31855'), 'https://santarosaclassfinder.vercel.app/shortlist');
  assert.equal(pathOnly('https://santarosaclassfinder.vercel.app/course/ENGL%20C1000?time=morning'), 'https://santarosaclassfinder.vercel.app/course/ENGL%20C1000');
});
