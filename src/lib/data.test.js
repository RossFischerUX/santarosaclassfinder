import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { countTerm, DataError, loadTerm, loadTermsIndex, pickNewestTerm, validateTermsIndex } from './data.js';

const realIndex = JSON.parse(readFileSync(new URL('../../data/terms.json', import.meta.url)));

function fakeFetch(routes) {
  const calls = [];
  const fn = async (url, init) => {
    calls.push({ url, init });
    const r = routes[url];
    if (r instanceof Error) throw r;
    if (r === undefined) return { ok: false, status: 404, json: async () => ({}) };
    return { ok: true, status: 200, json: async () => (typeof r === 'string' ? JSON.parse(r) : r) };
  };
  fn.calls = calls;
  return fn;
}

const term = (code, extra = {}) => ({ code, description: `T${code}`, file: `${code}.json`, ...extra });

test('pickNewestTerm picks the highest term code, wherever it is in the list', () => {
  assert.equal(pickNewestTerm([term('202730'), term('202670'), term('202750')]).code, '202750');
  assert.equal(pickNewestTerm([term('202670')]).code, '202670');
  assert.equal(pickNewestTerm([]), null);
});

test('the real data/terms.json passes validation and names a term file', () => {
  validateTermsIndex(realIndex);
  assert.match(pickNewestTerm(realIndex.terms).file, /^\d{6}\.json$/);
});

test('an index with no open terms is a no-terms error, not a crash', () => {
  assert.throws(() => validateTermsIndex({ terms: [] }), (e) => e instanceof DataError && e.kind === 'no-terms');
  assert.throws(() => validateTermsIndex({}), (e) => e.kind === 'bad-data');
  assert.throws(() => validateTermsIndex({ terms: [{ code: '2027', file: 'x.json', description: 'x' }] }), (e) => e.kind === 'bad-data');
});

test('loadTermsIndex asks for /data/terms.json and revalidates the cache', async () => {
  const f = fakeFetch({ '/data/terms.json': { terms: [term('202730')] } });
  const index = await loadTermsIndex(f);
  assert.equal(index.terms[0].code, '202730');
  assert.equal(f.calls[0].init.cache, 'no-cache');
});

test('network failures and HTTP errors become network DataErrors', async () => {
  await assert.rejects(loadTermsIndex(fakeFetch({ '/data/terms.json': new TypeError('offline') })), (e) => e.kind === 'network');
  await assert.rejects(loadTermsIndex(fakeFetch({})), (e) => e.kind === 'network' && /404/.test(e.message));
});

test('a term file that is not JSON, has no courses, or is the wrong term is bad-data', async () => {
  const info = term('202730');
  const bad = { ok: true, status: 200, json: async () => { throw new SyntaxError('Unexpected token <'); } };
  await assert.rejects(loadTerm(async () => bad, info), (e) => e.kind === 'bad-data');
  await assert.rejects(loadTerm(fakeFetch({ '/data/202730.json': { term: '202730', fetchedAt: '2026-12-10T08:00:00Z' } }), info), (e) => e.kind === 'bad-data');
  await assert.rejects(loadTerm(fakeFetch({ '/data/202730.json': { term: '202670', fetchedAt: '2026-12-10T08:00:00Z', courses: [] } }), info), /expected 202730/);
  await assert.rejects(loadTerm(fakeFetch({ '/data/202730.json': { term: '202730', fetchedAt: 'yesterday', courses: [] } }), info), /fetchedAt/);
});

test('countTerm counts courses and their sections', () => {
  const t = { courses: [{ sections: [{}, {}] }, { sections: [{}] }, { sections: [] }] };
  assert.deepEqual(countTerm(t), { courses: 3, sections: 3 });
});

test('the real newest term loads and its counts match terms.json', async () => {
  const info = pickNewestTerm(realIndex.terms);
  const raw = readFileSync(new URL(`../../data/${info.file}`, import.meta.url), 'utf8');
  const loaded = await loadTerm(fakeFetch({ [`/data/${info.file}`]: raw }), info);
  assert.deepEqual(countTerm(loaded), { courses: info.courses, sections: info.sections });
});
