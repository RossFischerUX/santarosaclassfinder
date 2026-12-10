import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Every page in src/App.jsx must be rewritten to the app by vercel.json; anything else gets
// dist/404.html with a real 404 status (tools/site-plugin.mjs).
const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
const vercel = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'));
// Vercel sources are path-to-regexp: ":name(a|b)" is a group, ":name" one path segment.
const toRegExp = (source) => new RegExp(`^${source.replace(/:\w+(\([^)]*\))/g, '$1').replace(/:\w+/g, '[^/]+')}$`);
const rewritten = (path) => vercel.rewrites.some((r) => toRegExp(r.source).test(path));

test('vercel.json rewrites every app route, and nothing else', () => {
  const paths = [...app.matchAll(/<Route path="([^"*]+)"/g)].map((m) => `/${m[1].replace(':id', 'ENGL%20C1000')}`);
  assert.ok(paths.length >= 6);
  for (const p of paths) assert.ok(rewritten(p), `${p} is not rewritten to the app`);
  for (const p of ['/nope', '/course', '/course/', '/schedulex', '/shortlist', '/data/202730.json', '/assets/x.js']) assert.ok(!rewritten(p), `${p} should not be rewritten`);
});
