// Turns raw Banner section records into the site's data shape:
// one record per course, with its sections nested, in plain, predictable fields.

const DAYS = [
  ['monday', 'M'],
  ['tuesday', 'T'],
  ['wednesday', 'W'],
  ['thursday', 'R'],
  ['friday', 'F'],
  ['saturday', 'S'],
  ['sunday', 'U'],
];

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

export function meetingsOf(raw) {
  return (raw.meetingsFaculty ?? [])
    .map(({ meetingTime: m = {} }) => {
      const days = DAYS.filter(([k]) => m[k]).map(([, d]) => d);
      const type = m.meetingTypeDescription ?? '';
      return {
        days,
        start: hhmm(m.beginTime),
        end: hhmm(m.endTime),
        startDate: isoDate(m.startDate),
        endDate: isoDate(m.endDate),
        building: m.buildingDescription ?? null,
        room: m.room ?? null,
        campus: m.campusDescription ?? null,
        type: type || null,
        // Online meetings: "live" ones have set times (e.g. "Online Lecture Synchronous" on Zoom)
        online: /online/i.test(type),
        live: /online/i.test(type) ? Boolean(m.beginTime && days.length) : null,
        byArrangement: /by arrangement/i.test(type),
      };
    })
    .sort((a, b) => (a.startDate ?? '').localeCompare(b.startDate ?? '') || (a.start ?? '').localeCompare(b.start ?? ''));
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
    const d = (a.description ?? '').trim().replace(/^CalGETC\b/i, 'Cal-GETC');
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

const uniq = (xs) => [...new Set(xs)];

export function normalizeSection(raw) {
  const meetings = meetingsOf(raw);
  const timed = meetings.filter((m) => m.start && m.days.length);
  const instructors = [...(raw.faculty ?? [])]
    .sort((a, b) => Number(b.primaryIndicator) - Number(a.primaryIndicator))
    .map((f) => f.displayName)
    .filter(Boolean);
  const dates = meetings.flatMap((m) => [m.startDate, m.endDate]).filter(Boolean).sort();
  const online = meetings.filter((m) => m.online);
  const tags = tagsOf(raw.sectionAttributes);
  return {
    crn: raw.courseReferenceNumber,
    section: raw.sequenceNumber,
    title: raw.courseTitle,
    format: formatOf(raw),
    scheduleType: raw.scheduleTypeDescription ?? null,
    campus: raw.campusDescription ?? null,
    instructors,
    meetings: meetings.map(({ days, start, end, startDate, endDate, building, room, type, live, byArrangement }) => ({
      days, start, end, startDate, endDate, building, room, type, live, byArrangement,
    })),
    noSetTime: timed.length === 0,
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
 * @param {object} details map of "SUBJ NUM" -> {description, prerequisites}
 */
export function normalizeTerm(rawSections, { term, termDescription, details = {}, fetchedAt = new Date().toISOString() }) {
  const byCourse = new Map();
  for (const raw of rawSections) {
    const key = `${raw.subject} ${raw.courseNumber}`;
    if (!byCourse.has(key)) {
      byCourse.set(key, {
        id: key,
        subject: raw.subject,
        subjectName: raw.subjectDescription ?? raw.subject,
        number: raw.courseNumber,
        title: raw.courseTitle,
        description: details[key]?.description ?? null,
        prerequisites: details[key]?.prerequisites ?? null,
        sections: [],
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
    for (const s of c.sections) {
      delete s.tags;
      if (s.title === c.title) delete s.title; // only kept when a section has its own title
    }
    return c;
  });
  courses.sort((a, b) => a.subject.localeCompare(b.subject) || a.number.localeCompare(b.number, 'en', { numeric: true }));

  return {
    term,
    termDescription,
    fetchedAt,
    source: 'SRJC Banner Self-Service public class search (unofficial copy)',
    counts: { courses: courses.length, sections: rawSections.length },
    courses,
  };
}
