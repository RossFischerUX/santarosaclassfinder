import { test } from 'node:test';
import assert from 'node:assert/strict';
import { publishedDataFiles } from './site-plugin.mjs';

test('only terms.json and open term files are published, never details/ or raw/', () => {
  const files = publishedDataFiles({ terms: [{ file: '202730.json' }, { file: '202750.json' }], past: [{ file: '202670.json' }] });
  assert.deepEqual(files, ['terms.json', '202730.json', '202750.json']);
});
