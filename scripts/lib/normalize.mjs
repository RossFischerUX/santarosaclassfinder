// Turns raw Banner section records into the site's data shape:
// one record per course, with its sections nested, in plain, predictable fields.

import { readFileSync } from 'node:fs';
import { decodeEntities } from './text.mjs';
import { cleanPrereq } from './banner.mjs';

// New statewide code -> old SRJC code, e.g. "ENGL C1000" -> "ENGL 1A". Edit the JSON file to extend.
export const RENUMBERED = JSON.parse(
  readFileSync(new URL('../data/renumbered-courses.json', import.meta.url), 'utf8'),
).courses;

// Banner keeps the bare number in courseNumber ("1000") and the number students see,
// with the statewide C prefix, in courseDisplay ("C1000").
export const courseNumberOf = (raw) => (raw.courseDisplay ?? '').trim() || raw.courseNumber;

const DAYS = [
  ['monday', 'M'],
  ['tuesday', 'T'],
  ['wednesday', 'W'],
  ['thursday', 'R'],
  ['friday', 'F'],
  ['saturday', 'S'],
  ['sunday', 'U'],
];

const uniq = (xs) => [...new Set(xs)];

// "1320" -> "13:20"; null stays null
export const hhmm = (t) => (t && /^\d{4}$/.test(t) ? `${t.slice(0, 2)}:${t.slice(2)}` : null);

// "05/19/2027" -> "2027-05-19"
export const isoDate = (d) => {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(d ?? '');
  return m ? `${m[3]}-${m[1]}-${m[2]}` : null;
};

// Banner instructional method -> in-person | online | hybrid | hyflex | other
// SRJC codes seen Spring 2027: 0 Classroom/Lab (Face to Face), 1 Exclusively Online, 2 Hybrid, HF Hyflex
export function formatOf(raw) {
  const code = (raw.instructionalMethod ?? '').toUpperCase();
  const desc = (raw.instructionalMethodDescription ?? '').toLowerCase();
  if (code === 'HF' || desc.includes('hyflex')) return 'hyflex';
  if (code === '2' || desc.includes('hybrid')) return 'hybrid';
  if (code === '1' || desc.includes('online')) return 'online';
  if (code === '0' || desc.includes('face to face') || desc.includes('classroom')) return 'in-person';
  return 'other';
}

// Banner can send the same meeting more than once (e.g. ENGR 49, NRA 150A).
// Collapse rows that read the same once normalized.
const dedupe = (meetings) => {
  const seen = new Set();
  return meetings.filter((m) => {
    const key = JSON.stringify(m);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

export function meetingsOf(raw) {
  const all = (raw.meetingsFaculty ?? [])
    .map(({ meetingTime: m = {} }) => {
      const days = DAYS.filter(([k]) => m[k]).map(([, d]) => d);
      const type = m.meetingTypeDescription ?? '';
      return {
        days,
        start: hhmm(m.beginTime),
        end: hhmm(m.endTime),
        startDate: isoDate(m.startDate),
        endDate: isoDate(m.endDate),
        building: decodeEntities(m.buildingDescription) ?? null,
        room: m.room ?? null,
        campus: decodeEntities(m.campusDescription) ?? null,
        type: type || null,
        // Online meetings: "live" ones have set times (e.g. "Online Lecture Synchronous" on Zoom)
        online: /online/i.test(type),
        live: /online/i.test(type) ? Boolean(m.beginTime && days.length) : null,
        byArrangement: /by arrangement/i.test(type),
      };
    })
    .sort((a, b) => (a.startDate ?? '').localeCompare(b.startDate ?? '') || (a.start ?? '').localeCompare(b.start ?? ''));
  return dedupe(all);
}

// A meeting that starts and ends on the same date (field trip, exam, orientation)
// happens once: it is not a weekly pattern and must not count toward day filters.
export const isOneDay = (m) => Boolean(m.startDate) && m.startDate === m.endDate;

// Banner's description bundles several texts, each after its own label:
//   [CCN Desc: statewide description] [Additionally, at SRJC, ...] [Rec Prep: ...] [Section information text: ...]
// Text before any label is the description. "Limits on Enrollment:" stays in the description.
const DESCRIPTION_PARTS = [
  { field: 'description', re: /CCN Desc:\s*/g },
  { field: 'srjcNotes', re: /(?:^|\n)(?=Additionally,? at SRJC\b)/g },
  { field: 'recommendedPrep', re: /\bRec Prep:\s*/g },
  { field: 'sectionNotes', re: /\bSection information text:\s*/g },
];

export function splitDescription(text) {
  const out = { description: null, srjcNotes: null, recommendedPrep: null, sectionNotes: null };
  const t = decodeEntities(text ?? '').trim();
  if (!t) return out;
  const marks = DESCRIPTION_PARTS.flatMap(({ field, re }) =>
    [...t.matchAll(re)].map((m) => ({ field, start: m.index, end: m.index + m[0].length })),
  ).sort((a, b) => a.start - b.start);
  const add = (field, s) => {
    const v = s.trim().replace(/\.{2,}$/, '.');
    if (v) out[field] = out[field] ? `${out[field]}\n${v}` : v;
  };
  add('description', t.slice(0, marks[0]?.start ?? t.length));
  marks.forEach((m, i) => add(m.field, t.slice(m.end, marks[i + 1]?.start ?? t.length)));
  return out;
}

export function statusOf(raw) {
  if (raw.seatsAvailable > 0) return 'open';
  if ((raw.waitAvailable ?? 0) > 0 && (raw.waitCapacity ?? 0) > 0) return 'waitlist';
  return 'full';
}

// GE / transfer / cost tags pulled out of Banner's section attributes
export function tagsOf(attributes = []) {
  const tags = { ge: [], transfer: [], cost: null, cid: [], spanish: false, other: [] };
  for (const a of attributes) {
    const d = decodeEntities(a.description ?? '').trim().replace(/^CalGETC\b/i, 'Cal-GETC');
    if (!d) continue;
    if (/^Transferable to/i.test(d)) tags.transfer.push(d.replace(/^Transferable to\s*/i, ''));
    // GE areas plus related requirements (e.g. "CSU US-1", "AA/AS Math Competency")
    else if (/^(Cal-GETC|IGETC|CSU|AA\/AS)\b/i.test(d)) tags.ge.push(d);
    else if (/taught in spanish/i.test(d)) tags.spanish = true;
    else if (/zero textbook cost/i.test(d)) tags.cost = 'zero';
    else if (/low textbook cost/i.test(d)) tags.cost = tags.cost ?? 'low';
    else if (/^C-ID/i.test(d)) tags.cid.push(d.replace(/^C-ID\s*/i, ''));
    else tags.other.push(d);
  }
  return tags;
}

// Banner shows "Instructor not available" when a meeting has no instructor; that is not a name.
const NOT_A_NAME = /^(instructor not available|tba|staff)$/i;

export function normalizeSection(raw) {
  const meetings = meetingsOf(raw);
  const weekly = meetings.filter((m) => !isOneDay(m));
  const oneDay = meetings.filter(isOneDay);
  const timed = weekly.filter((m) => m.start && m.days.length);
  // The section-level list only; Banner's per-meeting lists are often empty.
  // null means no instructor yet, so the site shows "Staff".
  const names = uniq(
    [...(raw.faculty ?? [])]
      .sort((a, b) => Number(b.primaryIndicator) - Number(a.primaryIndicator))
      .map((f) => decodeEntities(f.displayName ?? '').trim())
      .filter((n) => n && !NOT_A_NAME.test(n)),
  );
  const dates = meetings.flatMap((m) => [m.startDate, m.endDate]).filter(Boolean).sort();
  const online = meetings.filter((m) => m.online);
  const tags = tagsOf(raw.sectionAttributes);
  return {
    crn: raw.courseReferenceNumber,
    section: raw.sequenceNumber,
    title: decodeEntities(raw.courseTitle),
    format: formatOf(raw),
    scheduleType: raw.scheduleTypeDescription ?? null,
    campus: decodeEntities(raw.campusDescription) ?? null,
    instructors: names.length ? names : null,
    // Weekly patterns only; these are what day and time filters check.
    meetings: weekly.map(({ days, start, end, startDate, endDate, building, room, type, live, byArrangement }) => ({
      days, start, end, startDate, endDate, building, room, type, live, byArrangement,
    })),
    // One-time meetings (field trips, exams), listed by date.
    oneDayMeetings: oneDay.map(({ startDate, start, end, building, room, type, live }) => ({
      date: startDate, start, end, building, room, type, live,
    })),
    noSetTime: timed.length === 0,
    // No set weekly times and not purely online, so times are arranged with the instructor
    // ("Hours by Arrangement", work experience, in-person meetings with no time).
    timesArranged: timed.length === 0 && weekly.some((m) => !m.online),
    // For the online part of a class: live (set times), self-paced, mixed, or null if none online
    onlineTiming: !online.length
      ? null
      : online.every((m) => m.live)
        ? 'live'
        : online.some((m) => m.live)
          ? 'mixed'
          : 'self-paced',
    units: unitsOf(raw),
    startDate: dates[0] ?? null,
    endDate: dates.at(-1) ?? null,
    partOfTerm: raw.partOfTerm ?? null,
    status: statusOf(raw),
    seats: {
      capacity: raw.maximumEnrollment ?? null,
      enrolled: raw.enrollment ?? null,
      available: raw.seatsAvailable ?? null,
      waitCapacity: raw.waitCapacity ?? null,
      waitCount: raw.waitCount ?? null,
    },
    linked: raw.isSectionLinked ? raw.linkIdentifier ?? true : null,
    textbookCost: tags.cost, // 'zero' | 'low' | null — varies by section
    spanish: tags.spanish,
    notes: tags.other,
    tags, // rolled up to the course, then removed (see normalizeTerm)
  };
}

export function unitsOf(raw) {
  const lo = raw.creditHourLow ?? raw.creditHours ?? null;
  const hi = raw.creditHourHigh ?? null;
  return hi != null && lo != null && hi !== lo ? { min: lo, max: hi } : { min: lo, max: lo };
}

/**
 * @param {object[]} rawSections Banner searchResults rows for one term
 * @param {object} details map of "SUBJ NUM" (Banner's bare number) -> {crn, description, prerequisites}
 */
export function normalizeTerm(rawSections, { term, termDescription, details = {}, fetchedAt = new Date().toISOString() }) {
  const byCourse = new Map();
  for (const raw of rawSections) {
    // The details cache is keyed by Banner's bare course number ("ENGL 1000").
    const key = `${raw.subject} ${raw.courseNumber}`;
    if (!byCourse.has(key)) {
      const number = courseNumberOf(raw);
      const id = `${raw.subject} ${number}`;
      const d = details[key] ?? {};
      const text = splitDescription(d.description);
      byCourse.set(key, {
        id,
        subject: raw.subject,
        subjectName: decodeEntities(raw.subjectDescription ?? raw.subject),
        number,
        oldCode: RENUMBERED[id] ?? null,
        title: decodeEntities(raw.courseTitle),
        description: text.description,
        srjcNotes: text.srjcNotes,
        recommendedPrep: text.recommendedPrep,
        prerequisites: cleanPrereq(d.prerequisites), // null = none
        sections: [],
        // Section notes belong to the one section whose details were fetched. Older cache
        // entries have no crn; the fetch script took the course's first row, as here.
        _notes: { crn: d.crn ?? raw.courseReferenceNumber, text: text.sectionNotes },
      });
    }
    byCourse.get(key).sections.push(normalizeSection(raw));
  }

  const courses = [...byCourse.values()].map((c) => {
    c.sections.sort((a, b) => a.section.localeCompare(b.section));
    // Units are per course, but Banner puts 0 on lab sections linked to a lecture
    // (e.g. CHEM 12B), so take the largest value any section shows.
    const lo = Math.min(...c.sections.map((s) => s.units.min ?? Infinity));
    const hi = Math.max(...c.sections.map((s) => s.units.max ?? -Infinity));
    c.units = Number.isFinite(hi) ? { min: c.sections.some((s) => s.linked) ? hi : Math.min(lo, hi), max: hi } : { min: null, max: null };
    c.noncredit = c.units.max === 0;
    const tags = c.sections.map((s) => s.tags);
    c.ge = uniq(tags.flatMap((t) => t.ge)).sort();
    c.transfer = uniq(tags.flatMap((t) => t.transfer)).sort();
    c.cid = uniq(tags.flatMap((t) => t.cid)).sort();
    c.formats = uniq(c.sections.map((s) => s.format)).sort();
    c.openSections = c.sections.filter((s) => s.status === 'open').length;
    const notes = c._notes;
    delete c._notes;
    for (const s of c.sections) {
      // Set only on the section the notes came from; other sections' notes are not fetched.
      if (notes.text && s.crn === notes.crn) s.sectionNotes = notes.text;
      delete s.tags;
      if (s.title === c.title) delete s.title; // only kept when a section has its own title
    }
    return c;
  });
  courses.sort((a, b) => a.subject.localeCompare(b.subject) || a.number.localeCompare(b.number, 'en', { numeric: true }));

  // When the term starts (the day most sections start; a few start weeks early) and the last day
  // any section meets. The fetch script uses them to skip terms that are under way or over.
  const sections = courses.flatMap((c) => c.sections);
  const starts = new Map();
  for (const s of sections) if (s.startDate) starts.set(s.startDate, (starts.get(s.startDate) ?? 0) + 1);
  const termStartDate = [...starts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0] ?? null;
  const lastClassDate = sections.map((s) => s.endDate).filter(Boolean).sort().at(-1) ?? null;

  return {
    term,
    termDescription,
    fetchedAt,
    termStartDate,
    lastClassDate,
    source: 'SRJC Banner Self-Service public class search (unofficial copy)',
    counts: { courses: courses.length, sections: rawSections.length },
    courses,
  };
}
