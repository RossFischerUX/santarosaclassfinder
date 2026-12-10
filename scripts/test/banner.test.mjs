import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createBannerClient } from '../lib/banner.mjs';

// A fake Banner that, like the real one, ties the chosen term to the session cookie.
function fakeBanner({ total = 250, failOnce = false, dropSessionAt = [] } = {}) {
  const drops = [...dropSessionAt];
  const sessions = new Map();
  let n = 0;
  let failed = false;
  const calls = [];
  const fetchImpl = async (url, { method, headers = {}, body }) => {
    const path = url.replace(/^.*\/ssb\//, '');
    calls.push(`${method} ${path.split('?')[0]}`);
    const cookie = /JSESSIONID=([^;]+)/.exec(headers.Cookie ?? '')?.[1];
    const reply = (status, data, setCookie) =>
      new Response(typeof data === 'string' ? data : JSON.stringify(data), {
        status,
        headers: setCookie ? { 'set-cookie': `JSESSIONID=${setCookie}; Path=/; HttpOnly` } : {},
      });

    if (failOnce && !failed && path.startsWith('searchResults/searchResults')) {
      failed = true;
      return reply(503, 'busy');
    }
    if (path.startsWith('classSearch/getTerms')) return reply(200, [{ code: '202730', description: 'Spring 2027' }]);
    if (path.startsWith('term/termSelection')) {
      const id = `s${++n}`;
      sessions.set(id, null);
      return reply(200, '<html>Select a Term</html>', id);
    }
    if (path.startsWith('classSearch/resetDataForm')) {
      assert.ok(cookie, 'resetDataForm must carry the session cookie');
      return reply(200, 'true');
    }
    if (path.startsWith('term/search')) {
      assert.ok(cookie, 'term/search must carry the session cookie');
      sessions.set(cookie, new URLSearchParams(body).get('term'));
      return reply(200, { fwdURL: '/classSearch' });
    }
    if (path.startsWith('searchResults/searchResults')) {
      const term = sessions.get(cookie);
      if (!term) return reply(200, { success: false, totalCount: 0, data: null });
      const q = new URL('http://x/' + path).searchParams;
      const off = Number(q.get('pageOffset'));
      if (drops[0] === off) {
        drops.shift();
        sessions.set(cookie, null); // the server forgets this session's term
        return reply(200, { success: false, totalCount: 0, data: null });
      }
      const size = Number(q.get('pageMaxSize'));
      const data = Array.from({ length: Math.max(0, Math.min(size, total - off)) }, (_, i) => ({
        term, courseReferenceNumber: String(30000 + off + i), subject: 'X', courseNumber: '1',
      }));
      return reply(200, { success: true, totalCount: total, data });
    }
    if (path.startsWith('searchResults/getCourseDescription')) return reply(200, '<section>An <b>intro</b> course.</section>');
    if (path.startsWith('searchResults/getSectionPrerequisites')) return reply(200, '<h3>Catalog Prerequisites</h3> None.');
    return reply(404, 'nope');
  };
  return { fetchImpl, calls };
}

test('pages through every section in a term using one session', async () => {
  const { fetchImpl } = fakeBanner({ total: 250 });
  const client = createBannerClient({ fetchImpl, delayMs: 0 });
  const pages = [];
  const rows = await client.getSections('202730', { pageSize: 100, onPage: (n) => pages.push(n) });
  assert.equal(rows.length, 250);
  assert.deepEqual(pages, [100, 200, 250]);
  assert.equal(new Set(rows.map((r) => r.courseReferenceNumber)).size, 250);
});

test('retries a temporary server error', async () => {
  const { fetchImpl } = fakeBanner({ total: 50, failOnce: true });
  const client = createBannerClient({ fetchImpl, delayMs: 0 });
  const rows = await client.getSections('202730');
  assert.equal(rows.length, 50);
});

test('a 404 stops at once instead of retrying', async () => {
  let calls = 0;
  const fetchImpl = async () => {
    calls++;
    return new Response('not found', { status: 404 });
  };
  const client = createBannerClient({ fetchImpl, delayMs: 0 });
  await assert.rejects(client.getTerms(), /HTTP 404/);
  assert.equal(calls, 1);
});

test('course details come back as plain text', async () => {
  const { fetchImpl } = fakeBanner();
  const client = createBannerClient({ fetchImpl, delayMs: 0 });
  const d = await client.getCourseDetails('202730', '30000');
  assert.equal(d.description, 'An intro course.');
  assert.equal(d.prerequisites, 'None.');
  assert.equal(d.crn, '30000', 'kept so section notes land on the right section');
});

test('a session Banner drops partway through is reopened and the page asked again', async () => {
  const { fetchImpl, calls } = fakeBanner({ total: 250, dropSessionAt: [200] });
  const client = createBannerClient({ fetchImpl, delayMs: 0 });
  const rows = await client.getSections('202730');
  assert.equal(rows.length, 250);
  assert.equal(new Set(rows.map((r) => r.courseReferenceNumber)).size, 250, 'no page twice, none missing');
  assert.equal(calls.filter((c) => c.startsWith('GET term/termSelection')).length, 2);
});

test('a search that keeps failing still stops', async () => {
  const { fetchImpl } = fakeBanner({ total: 250, dropSessionAt: [100, 100, 100] });
  const client = createBannerClient({ fetchImpl, delayMs: 0 });
  await assert.rejects(client.getSections('202730'), /Search failed for term 202730 at offset 100/);
});
