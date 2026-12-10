// The shortlist's logic (spec build task 6): what is stored, saving and removing (linked lecture +
// lab together), time conflicts, "changed since you saved", and share links. Pure functions; the
// browser storage itself is in src/data/Shortlist.jsx. Words come from src/strings (t.shortlist).
//
// Stored in this browser only (localStorage), one list per term:
//   { v: 1, terms: { "202730": [ { crn, code, title, savedAt, snap } ] } }
// snap is a slim copy of the section when it was saved: enough to draw the list offline and to tell
// the student what changed since (seats, times, or the CRN gone from SRJC's schedule).

import { t } from '../strings/index.js';
import { formatDays, formatShortDate, formatTimeRange, toMinutes } from './format.js';

export const STORAGE_KEY = 'classfinder.shortlist';
const f = () => t.shortlist;

// ---------- Store ----------

export const emptyStore = () => ({ v: 1, terms: {} });

// Anything unreadable (old shape, hand-edited, another site's key) becomes an empty list rather
// than breaking the page.
export function parseStore(json) {
  try {
    const raw = typeof json === 'string' ? JSON.parse(json) : json;
    if (!raw || raw.v !== 1 || typeof raw.terms !== 'object' || raw.terms === null) return emptyStore();
    const terms = {};
    for (const [code, items] of Object.entries(raw.terms)) {
      if (!/^\d{6}$/.test(code) || !Array.isArray(items)) continue;
      const clean = items.filter((x) => x && /^\d{5}$/.test(String(x.crn)) && x.snap && typeof x.code === 'string');
      if (clean.length) terms[code] = clean;
    }
    return { v: 1, terms };
  } catch {
    return emptyStore();
  }
}

export const itemsFor = (store, term) => store.terms[term] ?? [];
export const crnsOf = (items) => items.map((x) => x.crn);

// The one shortlist count every place shows (header badge, collapsed tab, summaries, the save
// confirmation, announcements): saved sections still in SRJC's schedule. A linked lecture and lab
// are two sections (two CRNs to register). A section SRJC cancelled isn't counted; it stays listed,
// flagged, until removed. live: the term's sections by CRN (a Map or Set), or null while the data
// isn't loaded (then every saved item counts).
export const shortlistCount = (items, live) => (live ? items.filter((x) => live.has(x.crn)).length : items.length);

// The parts of a section kept with the saved item. Long text (notes) stays out.
export function snapshot(section) {
  const { crn, format, campus, instructors, meetings, oneDayMeetings, noSetTime, timesArranged, onlineTiming, units,
    startDate, endDate, status, seats, linked, scheduleType, partOfTerm } = section;
  return { crn, format, campus, instructors, meetings, oneDayMeetings, noSetTime, timesArranged, onlineTiming, units,
    startDate, endDate, status, seats, linked, scheduleType, partOfTerm };
}

export const makeItem = (course, section, savedAt = Date.now()) => ({
  crn: section.crn,
  code: course.id,
  title: course.title,
  savedAt,
  snap: snapshot(section),
});

function withItems(store, term, items) {
  const terms = { ...store.terms };
  if (items.length) terms[term] = items;
  else delete terms[term];
  return { ...store, terms };
}

// Adds items not already saved, at the end, in the order given.
export function addItems(store, term, newItems) {
  const items = itemsFor(store, term);
  const have = new Set(crnsOf(items));
  const add = newItems.filter((x) => !have.has(x.crn) && have.add(x.crn));
  return add.length ? withItems(store, term, [...items, ...add]) : store;
}

export function removeCrns(store, term, crns) {
  const drop = new Set(crns);
  const items = itemsFor(store, term);
  const next = items.filter((x) => !drop.has(x.crn));
  return next.length === items.length ? store : withItems(store, term, next);
}

// Puts removed items back where they were (Undo). removed: [{ item, index }] from removeWithUndo.
export function restoreItems(store, term, removed) {
  const items = [...itemsFor(store, term)];
  const have = new Set(crnsOf(items));
  for (const { item, index } of [...removed].sort((a, b) => a.index - b.index)) {
    if (have.has(item.crn)) continue;
    items.splice(Math.min(index, items.length), 0, item);
    have.add(item.crn);
  }
  return withItems(store, term, items);
}

// Removes crns and returns what Undo needs: { store, removed: [{ item, index }] }.
export function removeWithUndo(store, term, crns) {
  const drop = new Set(crns);
  const removed = [];
  itemsFor(store, term).forEach((item, index) => drop.has(item.crn) && removed.push({ item, index }));
  return { store: removeCrns(store, term, crns), removed };
}

// After the student has seen what changed, the saved copy catches up (except cancelled sections,
// which stay flagged until removed).
export function refreshSnapshots(store, term, sectionsByCrn) {
  const items = itemsFor(store, term);
  let changed = false;
  const next = items.map((item) => {
    const now = sectionsByCrn.get(item.crn);
    if (!now || !sectionChange(item.snap, now)) return item;
    changed = true;
    return { ...item, snap: snapshot(now) };
  });
  return changed ? withItems(store, term, next) : store;
}

// ---------- Linked lecture and lab ----------
// Banner codes a lecture "A1" and its labs "B1" within one course (CHEM 3B, 12B). A student takes
// the lecture and one of its labs. Decision (build log, task 6): a lab's heart saves that lab and
// its lecture; a lecture with several labs has no heart of its own; a lecture with exactly one lab
// shares the pair's heart; removing either removes both.

const linkParts = (s) => /^([AB])(\d+)$/.exec(s?.linked || '');

// How a section saves: { kind: 'single' | 'lab' | 'pair' | 'lecture-choose', crns: [...] }.
// crns are saved together (lecture first). 'lecture-choose': no heart, save one of its labs.
export function saveGroup(courseSections, section) {
  const m = linkParts(section);
  if (!m) return { kind: 'single', crns: [section.crn] };
  const lecture = courseSections.find((s) => linkParts(s)?.[1] === 'A' && linkParts(s)[2] === m[2]);
  const labs = courseSections.filter((s) => linkParts(s)?.[1] === 'B' && linkParts(s)[2] === m[2]);
  if (m[1] === 'B') return lecture ? { kind: 'lab', crns: [lecture.crn, section.crn], lecture } : { kind: 'single', crns: [section.crn] };
  if (labs.length === 1) return { kind: 'pair', crns: [section.crn, labs[0].crn], lab: labs[0] };
  if (labs.length === 0) return { kind: 'single', crns: [section.crn] };
  return { kind: 'lecture-choose', crns: [], labs };
}

// What removing crn takes with it, from the saved items alone (works offline): a lecture takes all
// its saved labs; a lab takes its lecture unless another of that lecture's labs is still saved.
export function removalGroup(items, crn) {
  const item = items.find((x) => x.crn === crn);
  const m = linkParts(item?.snap);
  if (!m) return [crn];
  const sameSet = items.filter((x) => x.code === item.code && linkParts(x.snap)?.[2] === m[2]);
  if (m[1] === 'A') return sameSet.map((x) => x.crn);
  const lecture = sameSet.find((x) => linkParts(x.snap)[1] === 'A');
  const otherLabs = sameSet.filter((x) => linkParts(x.snap)[1] === 'B' && x.crn !== crn);
  return lecture && otherLabs.length === 0 ? [lecture.crn, crn] : [crn];
}

// ---------- Times and conflicts ----------

const DAY_LETTERS = ['U', 'M', 'T', 'W', 'R', 'F', 'S']; // by getUTCDay()
export const WEEK = ['M', 'T', 'W', 'R', 'F', 'S', 'U'];
const dayOfDate = (iso) => DAY_LETTERS[new Date(`${iso}T00:00:00Z`).getUTCDay()];

// Every block of time a section takes: weekly meetings per day (with the dates they run) and
// one-day meetings on their date. Minutes since midnight.
export function meetingBlocks(section) {
  const blocks = [];
  for (const m of section.meetings || []) {
    if (!m.days?.length || !m.start || !m.end) continue;
    for (const day of m.days) {
      blocks.push({ day, start: toMinutes(m.start), end: toMinutes(m.end), from: m.startDate || section.startDate, to: m.endDate || section.endDate, weekly: true });
    }
  }
  for (const m of section.oneDayMeetings || []) {
    if (!m.date || !m.start || !m.end) continue;
    blocks.push({ day: dayOfDate(m.date), start: toMinutes(m.start), end: toMinutes(m.end), from: m.date, to: m.date, weekly: false });
  }
  return blocks;
}

export const weeklyBlocks = (section) => meetingBlocks(section).filter((b) => b.weekly);

// Two blocks clash when they share a weekday, their times overlap, and their date ranges overlap,
// so two 8-week sections in the same slot (first half, second half) don't conflict.
export function clash(a, b) {
  if (a.day !== b.day || a.start >= b.end || b.start >= a.end) return null;
  const from = a.from > b.from ? a.from : b.from;
  const to = a.to < b.to ? a.to : b.to;
  if (!from || !to || from > to) return null;
  return { day: a.day, start: Math.max(a.start, b.start), end: Math.min(a.end, b.end), from, to, oneDay: !a.weekly || !b.weekly };
}

// The overlaps between two sections, merged by time and dates: [{ days, start, end, from, to, oneDay }].
export function overlapsBetween(a, b) {
  const groups = new Map();
  const ba = meetingBlocks(a);
  const bb = meetingBlocks(b);
  for (const x of ba) {
    for (const y of bb) {
      const c = clash(x, y);
      if (!c) continue;
      const key = `${c.start}|${c.end}|${c.from}|${c.to}`;
      if (!groups.has(key)) groups.set(key, { days: [], start: c.start, end: c.end, from: c.from, to: c.to, oneDay: c.oneDay });
      const g = groups.get(key);
      if (!g.days.includes(c.day)) g.days.push(c.day);
    }
  }
  for (const g of groups.values()) g.days.sort((p, q) => WEEK.indexOf(p) - WEEK.indexOf(q));
  return [...groups.values()].sort((p, q) => WEEK.indexOf(p.days[0]) - WEEK.indexOf(q.days[0]) || p.start - q.start);
}

// entries: [{ crn, code, section }]. -> [{ a, b, overlaps }] for each pair that clashes, in list order.
export function findConflicts(entries) {
  const out = [];
  for (let i = 0; i < entries.length; i++) {
    for (let j = i + 1; j < entries.length; j++) {
      const overlaps = overlapsBetween(entries[i].section, entries[j].section);
      if (overlaps.length) out.push({ a: entries[i], b: entries[j], overlaps });
    }
  }
  return out;
}

// crn -> codes it clashes with, for rows.
export function conflictMap(conflicts) {
  const map = new Map();
  const add = (x, other) => {
    if (!map.has(x.crn)) map.set(x.crn, []);
    if (!map.get(x.crn).some((o) => o.crn === other.crn)) map.get(x.crn).push(other);
  };
  for (const c of conflicts) {
    add(c.a, c.b);
    add(c.b, c.a);
  }
  return map;
}

// An unsaved section against the saved ones: { others: [entry], days: ['T'] } or null.
export function wouldOverlap(section, savedEntries) {
  const others = [];
  const days = new Set();
  for (const e of savedEntries) {
    if (e.crn === section.crn) continue;
    const ov = overlapsBetween(section, e.section);
    if (!ov.length) continue;
    others.push(e);
    ov.forEach((o) => o.days.forEach((d) => days.add(d)));
  }
  return others.length ? { others, days: WEEK.filter((d) => days.has(d)) } : null;
}

// "Tue & Thu, 6:00–6:50 PM, for the whole term" / "Sat Mar 6, 9:00 AM–4:50 PM" / "… from Mar 29 to May 21"
export function overlapPhrase(overlap, bounds) {
  const time = formatTimeRange(minutesToHhmm(overlap.start), minutesToHhmm(overlap.end));
  if (overlap.from === overlap.to) return f().overlapOnDate(formatShortDate(overlap.from), formatDays(overlap.days), time);
  const whole = bounds?.start && bounds?.end && daysApart(overlap.from, bounds.start) <= 3 && daysApart(bounds.end, overlap.to) <= 7;
  return whole ? f().overlapWholeTerm(formatDays(overlap.days), time) : f().overlapDates(formatDays(overlap.days), time, formatShortDate(overlap.from), formatShortDate(overlap.to));
}

const daysApart = (a, b) => (Date.parse(`${a}T00:00:00Z`) - Date.parse(`${b}T00:00:00Z`)) / 86400000;
export const minutesToHhmm = (mins) => `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;

// ---------- Changed since saved ----------

const timesKey = (s) =>
  JSON.stringify([
    (s.meetings || []).map((m) => [m.days, m.start, m.end, m.startDate, m.endDate]),
    (s.oneDayMeetings || []).map((m) => [m.date, m.start, m.end]),
  ]);
const RANK = { open: 0, waitlist: 1, full: 2 };

// null, or { kind: 'cancelled' } / { kind: 'times' } / { kind: 'full' | 'waitlist', waitCount }.
// Only changes that matter for registering: the CRN is gone, the times moved, or seats got worse.
export function sectionChange(snap, now) {
  if (!now) return { kind: 'cancelled' };
  if (timesKey(snap) !== timesKey(now)) return { kind: 'times' };
  if ((RANK[now.status] ?? 0) > (RANK[snap.status] ?? 0)) return { kind: now.status, waitCount: now.seats?.waitCount ?? 0 };
  return null;
}

// ---------- Units ----------

// { min, max } over saved sections; a linked lab adds nothing (units are on the lecture).
export function unitsTotal(sections) {
  let min = 0;
  let max = 0;
  for (const s of sections) {
    if (linkParts(s)?.[1] === 'B') continue;
    const u = s.units || {};
    // Linked lectures read "0–5" in Banner; their units are the top of the range.
    if (linkParts(s) && u.min === 0) {
      min += u.max ?? 0;
      max += u.max ?? 0;
    } else {
      min += u.min ?? 0;
      max += u.max ?? u.min ?? 0;
    }
  }
  return { min, max };
}

// ---------- Share links ----------
// /shortlist#term=202730&crns=31812,30455. After the #, so the CRNs never reach the server's logs.

export function buildShareHash(term, crns) {
  return crns.length ? `#term=${term}&crns=${crns.join(',')}` : '';
}

// -> { term, crns } or null when the hash isn't a shortlist link.
export function parseShareHash(hash) {
  const params = new URLSearchParams(String(hash || '').replace(/^#/, ''));
  const term = params.get('term');
  const crns = (params.get('crns') || '').split(',').map((x) => x.trim()).filter((x) => /^\d{5}$/.test(x));
  if (!term || !/^\d{6}$/.test(term) || !crns.length) return null;
  return { term, crns: [...new Set(crns)] };
}

export const sameCrns = (a, b) => a.length === b.length && [...a].sort().join() === [...b].sort().join();

// ---------- Week grid ----------

// The hours the week shows: earliest start to latest end in whole hours, at least minHours.
// days: Mon–Fri, plus Sat/Sun only when something meets then.
export function weekFrame(blockLists, { minHours = 4 } = {}) {
  const all = blockLists.flat();
  const used = new Set(all.map((b) => b.day));
  const days = WEEK.filter((d) => !['S', 'U'].includes(d) || used.has(d));
  if (!all.length) return { days, startHour: 9, endHour: 9 + minHours };
  let startHour = Math.floor(Math.min(...all.map((b) => b.start)) / 60);
  let endHour = Math.ceil(Math.max(...all.map((b) => b.end)) / 60);
  while (endHour - startHour < minHours) {
    if (endHour < 24) endHour++;
    else startHour--;
  }
  return { days, startHour, endHour };
}

// The week grid's blocks: each section's weekly meetings, amber where they clash with another
// listed section. entries: [{ crn, code, title?, section }] -> [{ crn, code, title, day, start, end, conflict }]
export function weekBlocks(entries) {
  const per = entries.map((e) => ({ e, blocks: weeklyBlocks(e.section) }));
  const out = [];
  for (const { e, blocks } of per) {
    for (const b of blocks) {
      const conflict = per.some((o) => o.e.crn !== e.crn && o.blocks.some((x) => clash(b, x)));
      // One block per day and time, even when a section lists the same slot twice.
      if (!out.some((x) => x.crn === e.crn && x.day === b.day && x.start === b.start && x.end === b.end)) {
        out.push({ crn: e.crn, code: e.code, title: e.title ?? null, day: b.day, start: b.start, end: b.end, conflict });
      }
    }
  }
  return out;
}

// Lays out blocks of one day: overlapping blocks (in time of day) sit side by side.
// blocks: [{ start, end, ... }] -> same with { lane, lanes }.
export function layoutDay(blocks) {
  const sorted = [...blocks].sort((a, b) => a.start - b.start || b.end - a.end);
  const out = [];
  let cluster = [];
  let clusterEnd = -1;
  const flush = () => {
    const laneEnds = [];
    const placed = cluster.map((b) => {
      let lane = laneEnds.findIndex((end) => end <= b.start);
      if (lane < 0) lane = laneEnds.length;
      laneEnds[lane] = b.end;
      return { ...b, lane };
    });
    placed.forEach((b) => out.push({ ...b, lanes: laneEnds.length }));
    cluster = [];
  };
  for (const b of sorted) {
    if (cluster.length && b.start >= clusterEnd) flush();
    cluster.push(b);
    clusterEnd = Math.max(clusterEnd, b.end);
  }
  if (cluster.length) flush();
  return out;
}

// Rows of the week grid: each hour, except runs of 3+ empty hours, which fold into one short band
// ("1 PM–5 PM · nothing saved"; design/README.md). -> { rows: [{ kind: 'hour', hour, at } |
// { kind: 'fold', from, to, at }], height, y(minutes) } where at, height and y are in hour units.
export const FOLD_HEIGHT = 0.5;
export function weekRows(frame, blocks, { foldAfter = 3 } = {}) {
  const busy = (h) => blocks.some((b) => b.start < (h + 1) * 60 && b.end > h * 60);
  const rows = [];
  let at = 0;
  let h = frame.startHour;
  while (h < frame.endHour) {
    let run = h;
    while (run < frame.endHour && !busy(run)) run++;
    if (run - h >= foldAfter) {
      rows.push({ kind: 'fold', from: h, to: run, at });
      at += FOLD_HEIGHT;
      h = run;
    } else {
      rows.push({ kind: 'hour', hour: h, at });
      at += 1;
      h++;
    }
  }
  const y = (mins) => {
    const hour = Math.floor(mins / 60);
    const row = rows.find((r) => (r.kind === 'hour' ? r.hour === hour : hour >= r.from && hour < r.to));
    if (!row) return at;
    return row.kind === 'hour' ? row.at + (mins % 60) / 60 : row.at;
  };
  return { rows, height: at, y };
}

// The narrow rail's week (design/README.md "Rules from the desktop review"): blocks that really
// clash are drawn as one amber block naming every course in it ("ENGL C1000", "MATH C2000"; subject
// and number, since students often take several classes in one subject), from the earliest
// start to the latest end; other blocks keep their own lanes. blocks: one day's weekBlocks.
// -> [{ codes, crns, start, end, conflict, lane, lanes }]
export function layoutDayCompact(blocks) {
  const clashing = blocks.filter((b) => b.conflict);
  const merged = [];
  // Group clashing blocks that overlap in time of day into one.
  for (const b of [...clashing].sort((x, y) => x.start - y.start)) {
    const last = merged[merged.length - 1];
    if (last && b.start < last.end) {
      last.end = Math.max(last.end, b.end);
      if (!last.codes.includes(b.code)) last.codes.push(b.code);
      if (!last.crns.includes(b.crn)) last.crns.push(b.crn);
    } else {
      merged.push({ codes: [b.code], crns: [b.crn], start: b.start, end: b.end, conflict: true });
    }
  }
  const plain = blocks.filter((b) => !b.conflict).map((b) => ({ codes: [b.code], crns: [b.crn], start: b.start, end: b.end, conflict: false }));
  return layoutDay([...merged, ...plain]);
}

// The phone week (shortlist page under 768 px; Ross's review): side-by-side lanes get too thin to
// read, so a crowded run of overlapping blocks becomes ONE block spanning all of them that opens a
// list. Crowded: 3+ lanes, or 2 lanes when tooNarrow(lanes) says two codes can't fit side by side.
// blocks: one day's weekBlocks -> layoutDay's blocks, except crowded runs, which come back as
// { group: true, crns, codes, start, end, conflict, count, lane: 0, lanes: 1 }.
export function groupCrowded(blocks, { tooNarrow = () => false } = {}) {
  const placed = layoutDay(blocks);
  const out = [];
  let run = [];
  let runEnd = -1;
  const flush = () => {
    if (!run.length) return;
    const lanes = run[0].lanes;
    if (lanes >= 3 || (lanes === 2 && tooNarrow(2))) {
      const crns = [...new Set(run.map((b) => b.crn))];
      out.push({
        group: true,
        crns,
        codes: crns.map((crn) => run.find((b) => b.crn === crn).code),
        start: Math.min(...run.map((b) => b.start)),
        end: Math.max(...run.map((b) => b.end)),
        conflict: run.some((b) => b.conflict),
        count: crns.length,
        lane: 0,
        lanes: 1,
      });
    } else out.push(...run);
    run = [];
  };
  // layoutDay keeps each overlapping run together and gives its blocks the run's lane count.
  for (const b of [...placed].sort((x, y) => x.start - y.start || y.end - x.end)) {
    if (run.length && b.start >= runEnd) flush();
    run.push(b);
    runEnd = Math.max(runEnd, b.end);
  }
  flush();
  return out;
}
