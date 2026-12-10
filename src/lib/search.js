// Course search in the browser (spec "Research: search and filter patterns").
// - Commas separate topics; a course matches if it matches ANY topic (OR).
// - Words within one topic must ALL match (AND): "us history".
// - Code (new C number and old number), title, subject and instructors are the main fields;
//   a course found only through its description is returned separately, so title and subject
//   matches always rank above description matches.
// The index is built once per term and cached by the term object.

import MiniSearch from 'minisearch';
import { t } from '../strings/index.js';

const STOP_WORDS = new Set(['a', 'an', 'and', 'the', 'of', 'to', 'in', 'for', 'on', 'with', 'or', 'at', 'by']);

// Lowercase, strip accents ("español" matches "espanol"), drop filler words.
export function processTerm(term) {
  const x = term.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  return STOP_WORDS.has(x) ? null : x;
}

// "psychology, sociology ,, Psychology" -> ["psychology", "sociology"]
export function parseTopics(q) {
  const seen = new Set();
  const out = [];
  for (const raw of String(q ?? '').split(',')) {
    const topic = raw.trim().replace(/\s+/g, ' ');
    const key = topic.toLowerCase();
    if (topic && !seen.has(key)) {
      seen.add(key);
      out.push(topic);
    }
  }
  return out;
}

// Every way a student might type the code: "ENGL C1000", "engl c1000", "englc1000", "engl 1000",
// and the old number "ENGL 1A" / "engl1a".
function codeText(course) {
  const forms = [course.id, course.id.replace(/\s+/g, '')];
  if (/^C\d/.test(course.number)) forms.push(course.number.slice(1));
  if (course.oldCode) forms.push(course.oldCode, course.oldCode.replace(/\s+/g, ''));
  return forms.join(' ');
}

function instructorText(course) {
  const names = new Set();
  for (const s of course.sections) for (const name of s.instructors || []) names.add(t.format.instructorName(name));
  return [...names].join(' ');
}

export const MAIN_FIELDS = ['code', 'title', 'subject', 'instructors'];
const ALL_FIELDS = [...MAIN_FIELDS, 'description'];
const BOOST = { code: 4, title: 3, subject: 2.5, instructors: 1.5, description: 1 };

const cache = new WeakMap();

export function buildSearchIndex(courses) {
  const started = globalThis.performance?.now?.() ?? Date.now();
  const mini = new MiniSearch({
    fields: ALL_FIELDS,
    storeFields: [],
    processTerm,
    searchOptions: { processTerm },
  });
  mini.addAll(
    courses.map((c) => ({
      id: c.id,
      code: codeText(c),
      title: c.title,
      subject: `${c.subject} ${c.subjectName ?? ''}`,
      instructors: instructorText(c),
      description: c.description ?? '',
    })),
  );
  const byId = new Map(courses.map((c) => [c.id, c]));
  const buildMs = (globalThis.performance?.now?.() ?? Date.now()) - started;
  return { mini, byId, courses, buildMs };
}

// One index per loaded term; the term object is the key, so a reload of the same term rebuilds.
export function searchIndexFor(term) {
  let index = cache.get(term);
  if (!index) {
    index = buildSearchIndex(term.courses);
    cache.set(term, index);
  }
  return index;
}

function topicOptions(fields, { loose }) {
  return {
    fields,
    combineWith: 'AND',
    boost: BOOST,
    // Main fields: "psych" finds "psychology"; one-character words ("art 1") must match exactly,
    // and a small typo allowance on long words only, so short codes never drift ("math" ≠ "bath").
    // Descriptions are long prose, so there only whole words count ("us" must not find "using").
    prefix: loose ? (term) => term.length >= 2 : false,
    fuzzy: loose ? (term) => (term.length >= 7 ? 0.15 : false) : false,
  };
}

// How a course matched one topic, best first:
// 0 code ("engl 1a", "chem 12b": the topic has a number and hit the code),
// 1 / 1.5 subject ("math", "psychology": listed in catalog order; the exact subject first),
// 2 title words, 3 instructor only.
function matchTier(topic, result, course) {
  const fields = new Set(Object.values(result.match).flat());
  if (/\d/.test(topic) && fields.has('code')) return 0;
  const key = topic.toLowerCase();
  // The topic names the subject itself ("english", "math") before subjects that only contain it (EMLS).
  if (key === course.subject.toLowerCase() || key === (course.subjectName ?? '').toLowerCase()) return 1;
  if (fields.has('subject') || fields.has('code')) return 1.5;
  if (fields.has('title')) return 2;
  return 3;
}

const collator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });

// A renumbered course sorts where its old number was (PSYC C1000, was PSYCH 1A, sorts as 1A),
// so intro courses stay at the top of their subject.
const sortNumber = (c) => (c.oldCode ? c.oldCode.split(' ').slice(1).join(' ') : c.number);

// Default order with no search: subject, then course number (natural: 1, 1A, 2, 10, 100).
export function compareCourses(a, b) {
  return collator.compare(a.subject, b.subject) || collator.compare(sortNumber(a), sortNumber(b)) || collator.compare(a.number, b.number);
}

export function defaultOrder(courses) {
  return [...courses].sort(compareCourses);
}

// -> { main: Hit[], description: Hit[], perTopic: [{ topic, courses }] }
// Hit = { course, topics: string[] (which of the student's topics it matched), score, tier }
export function searchCourses(index, topics) {
  const main = new Map();
  const description = new Map();
  const perTopic = [];

  const add = (map, id, topic, score, tier) => {
    const hit = map.get(id) ?? { course: index.byId.get(id), topics: [], score: 0, tier: 9 };
    hit.topics.push(topic);
    hit.score += score;
    hit.tier = Math.min(hit.tier, tier);
    map.set(id, hit);
  };

  for (const topic of topics) {
    const mainResults = index.mini.search(topic, topicOptions(MAIN_FIELDS, { loose: true }));
    for (const r of mainResults) add(main, r.id, topic, r.score, matchTier(topic, r, index.byId.get(r.id)));
    perTopic.push({ topic, courses: mainResults.length });
  }
  for (const topic of topics) {
    for (const r of index.mini.search(topic, topicOptions(ALL_FIELDS, { loose: false }))) {
      if (!main.has(r.id)) add(description, r.id, topic, r.score, 4);
    }
  }

  // Best kind of match first, then in the order the student typed the topics; subject matches read
  // best in catalog order, everything else by relevance.
  const topicIndex = (hit) => Math.min(...hit.topics.map((x) => topics.indexOf(x)));
  const rank = (a, b) =>
    a.tier - b.tier ||
    topicIndex(a) - topicIndex(b) ||
    (a.tier === 1 || a.tier === 1.5 ? compareCourses(a.course, b.course) : b.score - a.score || compareCourses(a.course, b.course));
  return { main: [...main.values()].sort(rank), description: [...description.values()].sort(rank), perTopic };
}
