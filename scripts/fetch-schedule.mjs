#!/usr/bin/env node
// Fetch SRJC's class schedule from Banner and write normalized JSON per term.
//
//   node scripts/fetch-schedule.mjs                 # every term open for registration that hasn't ended
//   node scripts/fetch-schedule.mjs --term 202730   # one term, ended or not
//   node scripts/fetch-schedule.mjs --details       # also fetch course descriptions + prerequisites
//   node scripts/fetch-schedule.mjs --raw           # also keep Banner's raw rows (data/raw/, git-ignored)
//
// Output: data/terms.json and data/<term>.json. Course details are cached in
// data/details/<term>.json so later runs only fetch courses they have not seen.

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { createBannerClient } from './lib/banner.mjs';
import { normalizeTerm } from './lib/normalize.mjs';
import { planTerms, pacificToday, hasEnded } from './lib/terms.mjs';

const args = process.argv.slice(2);
const flag = (name) => args.includes(`--${name}`);
const opt = (name) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};

const OUT = opt('out') ?? 'data';
const delayMs = Number(opt('delay') ?? 400);
const log = (...m) => console.log(...m);

const readJson = async (f, fallback) => (existsSync(f) ? JSON.parse(await readFile(f, 'utf8')) : fallback);
const writeJson = async (f, data, pretty = false) => {
  await mkdir(path.dirname(f), { recursive: true });
  await writeFile(f, JSON.stringify(data, null, pretty ? 2 : 0) + '\n');
};

async function main() {
  const client = createBannerClient({ delayMs, log });

  const allTerms = await client.getTerms();
  const today = pacificToday();
  const prior = await readJson(path.join(OUT, 'terms.json'), { terms: [] });
  // Terms already known to have ended (from the last run's dates) are skipped without a request.
  const { fetch: wanted, skipped } = planTerms({ allTerms, termCode: opt('term'), prior, today });
  for (const t of skipped) log(`Skipping ${t.description} (${t.code}): it has ended.`);
  if (!wanted.length && opt('term')) throw new Error(`No matching term. Banner lists: ${allTerms.map((t) => t.code).join(', ')}`);

  const index = [];
  const ended = [];
  for (const t of wanted) {
    const started = Date.now();
    log(`\n${t.description} (${t.code})`);
    const raw = await client.getSections(t.code, {
      onPage: (n, total) => log(`  sections ${n}/${total}`),
    });
    if (flag('raw')) await writeJson(path.join(OUT, 'raw', `${t.code}.json`), raw);

    // Course details: one lookup per course, cached across runs.
    const detailsFile = path.join(OUT, 'details', `${t.code}.json`);
    const details = await readJson(detailsFile, {});
    if (flag('details')) {
      const firstCrn = new Map();
      for (const s of raw) {
        const key = `${s.subject} ${s.courseNumber}`;
        if (!firstCrn.has(key)) firstCrn.set(key, s.courseReferenceNumber);
      }
      const todo = [...firstCrn].filter(([key]) => !details[key]);
      log(`  course details: ${firstCrn.size - todo.length} cached, ${todo.length} to fetch`);
      let n = 0;
      for (const [key, crn] of todo) {
        try {
          details[key] = await client.getCourseDetails(t.code, crn);
        } catch (err) {
          log(`  details failed for ${key}: ${err.message}`);
        }
        if (++n % 50 === 0) {
          log(`  details ${n}/${todo.length}`);
          await writeJson(detailsFile, details, true); // checkpoint
        }
      }
      await writeJson(detailsFile, details, true);
    }

    const termData = normalizeTerm(raw, { term: t.code, termDescription: t.description, details });
    // A term seen for the first time can turn out to be over; remember it so later runs skip it.
    if (!opt('term') && hasEnded(termData.lastClassDate, today)) {
      log(`  ${t.description} ended ${termData.lastClassDate}; not saving it.`);
      ended.push({ code: t.code, description: t.description, lastClassDate: termData.lastClassDate });
      continue;
    }
    await writeJson(path.join(OUT, `${t.code}.json`), termData);
    index.push({
      code: t.code,
      description: t.description,
      fetchedAt: termData.fetchedAt,
      lastClassDate: termData.lastClassDate,
      courses: termData.counts.courses,
      sections: termData.counts.sections,
      file: `${t.code}.json`,
    });
    log(`  wrote ${termData.counts.courses} courses, ${termData.counts.sections} sections in ${Math.round((Date.now() - started) / 1000)}s`);
  }

  // Keep entries for terms not fetched this run, so a single-term run doesn't drop the others.
  // A scheduled run drops terms that have ended from the list the site reads.
  const fresh = (p) => !index.some((i) => i.code === p.code);
  const byCode = (a, b) => b.code.localeCompare(a.code);
  const stillOn = (p) => opt('term') || !hasEnded(p.lastClassDate, today);
  const terms = [...index, ...prior.terms.filter((p) => fresh(p) && stillOn(p))].sort(byCode);
  const endedList = [
    ...ended,
    ...prior.terms.filter((p) => fresh(p) && !stillOn(p)).map(({ code, description, lastClassDate }) => ({ code, description, lastClassDate })),
    ...(prior.ended ?? []).filter((p) => fresh(p) && !ended.some((e) => e.code === p.code)),
  ].sort(byCode);
  await writeJson(
    path.join(OUT, 'terms.json'),
    { updatedAt: new Date().toISOString(), terms, ended: endedList },
    true,
  );
  log('\nDone.');
}

main().catch((err) => {
  console.error(`\nFetch failed: ${err.message}${err.cause ? ` (${err.cause.code ?? err.cause.message})` : ''}`);
  process.exit(1);
});
