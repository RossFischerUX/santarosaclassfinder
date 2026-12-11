// Turning class records (data/<term>.json) into the words on a card: days, times, dates, seats,
// places. Pure functions; the words themselves come from src/strings (t.format), so a translation
// changes the words without touching this logic. Reused by results, course detail and shortlist.

import { t } from '../strings/index.js';

const DAY_ORDER = ['M', 'T', 'W', 'R', 'F', 'S', 'U'];
const DAY_MS = 24 * 60 * 60 * 1000;
const f = () => t.format;

// ---------- Days and times ----------

// ["M","W"] -> "Mon & Wed"; ["M","T","W","R","F"] -> "Mon–Fri". Runs of 3+ days in a row collapse.
export function formatDays(days) {
  const sorted = [...new Set(days)].sort((a, b) => DAY_ORDER.indexOf(a) - DAY_ORDER.indexOf(b));
  const parts = [];
  let i = 0;
  while (i < sorted.length) {
    let j = i;
    while (j + 1 < sorted.length && DAY_ORDER.indexOf(sorted[j + 1]) === DAY_ORDER.indexOf(sorted[j]) + 1) j++;
    if (j - i >= 2) {
      parts.push(f().dayRun(f().days[sorted[i]], f().days[sorted[j]]));
    } else {
      for (let k = i; k <= j; k++) parts.push(f().days[sorted[k]]);
    }
    i = j + 1;
  }
  return f().dayList(parts);
}

// "13:05" -> 785
export function toMinutes(hhmm) {
  if (!hhmm) return null;
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

function clockParts(hhmm) {
  const mins = toMinutes(hhmm);
  const h24 = Math.floor(mins / 60);
  const m = mins % 60;
  const h = h24 % 12 === 0 ? 12 : h24 % 12;
  return { text: f().clock(h, m), mer: f().meridiem(h24 >= 12) };
}

// ("09:00", "10:15") -> "9:00–10:15 AM"; ("11:00", "12:15") -> "11:00 AM–12:15 PM"
export function formatTimeRange(start, end) {
  const a = clockParts(start);
  const b = clockParts(end);
  return f().timeRange(a.text, b.text, a.mer, b.mer);
}

// ---------- Dates ----------

// Dates in the data are calendar dates ("2027-02-08"), read as UTC so no time zone can shift them.
const parseDate = (iso) => Date.parse(`${iso}T00:00:00Z`);

function monthDay(iso) {
  const d = new Date(parseDate(iso));
  const month = new Intl.DateTimeFormat(t.locale, { month: 'short', timeZone: 'UTC' }).format(d);
  return { month, day: d.getUTCDate(), weekday: new Intl.DateTimeFormat(t.locale, { weekday: 'short', timeZone: 'UTC' }).format(d) };
}

export function formatShortDate(iso) {
  const { month, day } = monthDay(iso);
  return f().shortDate(month, day);
}

export function formatDayAndDate(iso) {
  const { weekday, month, day } = monthDay(iso);
  return f().dayAndDate(weekday, month, day);
}

// Calendar weeks a date range touches, counting both ends: Mar 29 – May 21 is 8 weeks.
export function weeksBetween(startIso, endIso) {
  const days = Math.round((parseDate(endIso) - parseDate(startIso)) / DAY_MS) + 1;
  return Math.max(1, Math.ceil(days / 7));
}

function mostCommon(values) {
  const counts = new Map();
  let best = null;
  for (const v of values) {
    const c = (counts.get(v) || 0) + 1;
    counts.set(v, c);
    if (best === null || c > counts.get(best)) best = v;
  }
  return best;
}

// The term's usual first and last class days, from the full-term sections (Banner part of term "1").
export function termBounds(courses) {
  const all = courses.flatMap((c) => c.sections);
  const full = all.filter((s) => s.partOfTerm === '1');
  const pool = full.length ? full : all;
  return { start: mostCommon(pool.map((s) => s.startDate)), end: mostCommon(pool.map((s) => s.endDate)) };
}

const START_SLACK_DAYS = 3; // a section starting within 3 days of the term counts as on time
const END_SLACK_DAYS = 7; // finals-week endings (May 18–28 in Spring 2027) count as full term
const LATE_START_MAX_DAYS = 31; // up to about a month late and running to the end: just "Starts Feb 8"

// null for full-term sections, else "Starts Feb 8" or "Mar 29 – May 21 (8 weeks)".
export function formatSectionDates(section, bounds) {
  const { startDate: start, endDate: end } = section;
  if (!start || !end || !bounds?.start || !bounds?.end) return null;
  const lateBy = (parseDate(start) - parseDate(bounds.start)) / DAY_MS;
  const endsOnTime = parseDate(end) >= parseDate(bounds.end) - END_SLACK_DAYS * DAY_MS;
  if (Math.abs(lateBy) <= START_SLACK_DAYS && endsOnTime) return null;
  if (endsOnTime && lateBy > 0 && lateBy <= LATE_START_MAX_DAYS) return f().starts(formatShortDate(start));
  if (start === end) return section.oneDayMeetings?.length ? null : f().oneDate(formatShortDate(start)); // the headline has the date
  return f().dateRange(formatShortDate(start), formatShortDate(end), weeksBetween(start, end));
}

// ---------- Section headline: days and times ----------

const isOnlineBuilding = (b) => typeof b === 'string' && /^Online/.test(b);
const kindOf = (type) => (/lab/i.test(type || '') ? 'lab' : 'class');

function timedGroups(section) {
  const groups = new Map();
  for (const m of section.meetings) {
    if (!m.days?.length || !m.start || !m.end) continue;
    const key = [kindOf(m.type), m.live ? 'live' : '', [...m.days].sort().join('')].join('|');
    if (!groups.has(key)) groups.set(key, { kind: kindOf(m.type), live: !!m.live, days: m.days, times: [] });
    const g = groups.get(key);
    if (!g.times.some((x) => x.start === m.start && x.end === m.end)) g.times.push({ start: m.start, end: m.end });
  }
  const list = [...groups.values()];
  for (const g of list) g.times.sort((a, b) => toMinutes(a.start) - toMinutes(b.start));
  return list.sort(
    (a, b) =>
      toMinutes(a.times[0].start) - toMinutes(b.times[0].start) ||
      DAY_ORDER.indexOf(a.days[0]) - DAY_ORDER.indexOf(b.days[0]),
  );
}

function oneDayParts(section, maxDates) {
  const odm = section.oneDayMeetings || [];
  if (!odm.length) return null;
  // Times per date ("Sat Apr 10, 8:00–11:50 AM and 12:30–4:20 PM"), then dates that share times.
  const byDate = new Map();
  for (const m of [...odm].sort((a, b) => a.date.localeCompare(b.date) || (a.start || '').localeCompare(b.start || ''))) {
    if (!byDate.has(m.date)) byDate.set(m.date, []);
    const time = m.start && m.end ? formatTimeRange(m.start, m.end) : null;
    if (time && !byDate.get(m.date).includes(time)) byDate.get(m.date).push(time);
  }
  const byTimes = new Map();
  for (const [date, times] of byDate) {
    const key = f().timesJoin(times);
    if (!byTimes.has(key)) byTimes.set(key, []);
    byTimes.get(key).push(date);
  }
  const fieldTrip = odm.every((m) => m.building === 'Field Excursion');
  const groups = [...byTimes.entries()].map(([time, dates]) => {
    const shown = dates.slice(0, maxDates).map(formatDayAndDate);
    return { dates: f().oneDayDates(shown, dates.length - shown.length), time };
  });
  return { label: f().oneDayLabel(byDate.size, fieldTrip), groups };
}

function oneDayLine(section, maxDates) {
  const parts = oneDayParts(section, maxDates);
  return parts && f().oneDayLine(parts.label, parts.groups);
}

// The section's headline lines, in order, per design-system.md "Section row" and the spec's edge
// cases. { lines: string[], moreTimes: number }. maxTimed caps the weekly patterns shown (cards: 2).
export function sectionHeadline(section, { maxTimed = Infinity, maxOneDayDates = 3 } = {}) {
  const fmt = f();
  const groups = timedGroups(section);
  const untimed = section.meetings.filter((m) => !m.days?.length || !m.start);
  const selfPaced = untimed.some((m) => isOnlineBuilding(m.building) && !m.byArrangement);
  const arranged = untimed.some((m) => m.byArrangement) || section.timesArranged;
  const kinds = new Set([...groups.map((g) => g.kind), ...untimed.filter((m) => !m.byArrangement).map((m) => kindOf(m.type))]);
  const showKind = kinds.size > 1 && groups.length > 0;
  const linkedKind = section.linked && !showKind ? (/lab/i.test(section.scheduleType) ? fmt.kind.lab : fmt.kind.lecture) : null;

  let formatPrefix = null;
  if (section.format === 'hybrid') formatPrefix = fmt.formatPrefix.hybrid;
  else if (section.format === 'hyflex') formatPrefix = fmt.formatPrefix.hyflex;
  else if (section.format === 'online' && groups.some((g) => g.live)) formatPrefix = fmt.formatPrefix.live;

  const lines = [];
  const shown = groups.slice(0, maxTimed);
  shown.forEach((g, i) => {
    const parts = [];
    if (i === 0 && formatPrefix) parts.push(formatPrefix);
    else if (g.live && section.format !== 'online') parts.push(fmt.formatPrefix.live);
    if (showKind) parts.push(fmt.kind[g.kind]);
    else if (linkedKind) parts.push(linkedKind);
    parts.push(formatDays(g.days));
    parts.push(fmt.timesJoin(g.times.map((x) => formatTimeRange(x.start, x.end))));
    lines.push(parts.join(fmt.sep));
  });

  const oneDay = oneDayLine(section, maxOneDayDates);
  if (groups.length === 0 && untimed.length === 0 && oneDay) {
    // Only one-day meetings (a Saturday workshop): the dates are the headline.
  } else if (groups.length === 0) {
    if (section.timesArranged) {
      lines.push(formatPrefix && section.format !== 'online' ? `${formatPrefix}${fmt.sep}${fmt.timesArranged}` : fmt.timesArranged);
    } else if (section.format === 'online' || selfPaced) {
      lines.push(formatPrefix && section.format !== 'online' ? `${formatPrefix}${fmt.sep}${fmt.selfPaced}` : fmt.selfPaced);
    } else {
      lines.push(formatPrefix ? `${formatPrefix}${fmt.sep}${fmt.noSetTimes}` : fmt.noSetTimes);
    }
  } else {
    if (selfPaced) lines.push(fmt.plusSelfPaced);
    if (arranged) lines.push(fmt.plusArranged);
  }

  if (oneDay) lines.push(oneDay);
  return { lines, moreTimes: Math.max(0, groups.length - shown.length) };
}

// ---------- Time-first rows (design/refresh "Section row") ----------

// ["M","W"] -> "Mon · Wed" (shown in caps); ["M","T","W","R","F"] -> "Mon–Fri".
export function formatDayBlock(days) {
  const sorted = [...new Set(days)].sort((a, b) => DAY_ORDER.indexOf(a) - DAY_ORDER.indexOf(b));
  const parts = [];
  let i = 0;
  while (i < sorted.length) {
    let j = i;
    while (j + 1 < sorted.length && DAY_ORDER.indexOf(sorted[j + 1]) === DAY_ORDER.indexOf(sorted[j]) + 1) j++;
    if (j - i >= 2) parts.push(f().dayRun(f().days[sorted[i]], f().days[sorted[j]]));
    else for (let k = i; k <= j; k++) parts.push(f().days[sorted[k]]);
    i = j + 1;
  }
  return parts.join(f().sep);
}

const firstDay = (days) => Math.min(...days.map((d) => DAY_ORDER.indexOf(d)));

// The same facts as sectionHeadline, split for the time-first row:
//   blocks: one per meeting pattern and time, in weekday order (CRN 31777: Tue 6:00 PM, then Wed
//     9:00 AM): { label, start: "9:00 AM", end: "to 10:15 AM", days: "Mon · Wed" }. label is
//     "Lab", "Lecture" or "Online, live" when the section needs it, else null.
//   untimed: the time column's words when nothing meets weekly ("Self-paced", "Times arranged",
//     "No set meeting times", "One-day meeting"). noTimes: "No set meeting times" for the details
//     column of a self-paced or arranged section (the place line's spot).
//   format: the bold format line ("In person", "Hybrid", "HyFlex", "Online, live"), or null.
//   plus: "plus self-paced online work" and the like. oneDay: the one-day meetings line.
//   moreTimes: blocks left out by maxTimed.
export function sectionTimeBlocks(section, { maxTimed = Infinity, maxOneDayDates = 3 } = {}) {
  const fmt = f();
  const groups = timedGroups(section);
  const untimedMeetings = section.meetings.filter((m) => !m.days?.length || !m.start);
  const selfPaced = untimedMeetings.some((m) => isOnlineBuilding(m.building) && !m.byArrangement);
  const arranged = untimedMeetings.some((m) => m.byArrangement) || section.timesArranged;
  const kinds = new Set([...groups.map((g) => g.kind), ...untimedMeetings.filter((m) => !m.byArrangement).map((m) => kindOf(m.type))]);
  const showKind = kinds.size > 1 && groups.length > 0;
  const linkedKind = section.linked && !showKind ? (/lab/i.test(section.scheduleType) ? fmt.kind.lab : fmt.kind.lecture) : null;

  let format = null;
  if (section.format === 'hybrid') format = fmt.formatPrefix.hybrid;
  else if (section.format === 'hyflex') format = fmt.formatPrefix.hyflex;
  else if (section.format === 'online' && groups.some((g) => g.live)) format = fmt.formatPrefix.live;
  else if (section.format === 'in-person') format = fmt.inPerson;

  const all = [];
  for (const g of groups) {
    const label = [g.live && section.format !== 'online' ? fmt.formatPrefix.live : null, showKind ? fmt.kind[g.kind] : linkedKind]
      .filter(Boolean).join(fmt.sep) || null;
    for (const x of g.times) {
      const a = clockParts(x.start);
      const b = clockParts(x.end);
      all.push({ label, start: fmt.clockWithMeridiem(a.text, a.mer), end: fmt.timeTo(fmt.clockWithMeridiem(b.text, b.mer)), days: formatDayBlock(g.days), order: [firstDay(g.days), toMinutes(x.start)] });
    }
  }
  all.sort((p, q) => p.order[0] - q.order[0] || p.order[1] - q.order[1]);
  const blocks = all.slice(0, maxTimed).map(({ order, ...b }) => b);

  const odm = oneDayParts(section, maxOneDayDates);
  let untimed = null;
  let noTimes = null;
  const plus = [];
  if (groups.length === 0) {
    if (untimedMeetings.length === 0 && odm) untimed = odm.label;
    else if (section.timesArranged) { untimed = fmt.colArranged; noTimes = fmt.noSetTimes; }
    else if (section.format === 'online' || selfPaced) {
      untimed = fmt.colSelfPaced;
      noTimes = fmt.noSetTimes;
      if (section.format === 'online') format = fmt.formatOnline;
    } else untimed = fmt.noSetTimes;
  } else {
    if (selfPaced) plus.push(fmt.plusSelfPaced);
    if (arranged) plus.push(fmt.plusArranged);
  }
  return { blocks, untimed, noTimes, format, plus, oneDay: odm ? fmt.oneDayLine(odm.label, odm.groups) : null, moreTimes: all.length - blocks.length };
}

// The section's place without its format word ("In person" sits on the format line): places and
// campus, "In person or online" for HyFlex, "Meets online at set times".
export function formatPlaceLine(section) {
  return formatPlaceParts(section).filter((p) => p !== f().inPerson).join(f().sep);
}

// Weekly start in minutes for sorting; sections with no set time sort last.
export function sectionSortKey(section) {
  const groups = timedGroups(section);
  if (!groups.length) return [1, 0, 0];
  return [0, toMinutes(groups[0].times[0].start), DAY_ORDER.indexOf(groups[0].days[0])];
}

export function compareSections(a, b) {
  const ka = sectionSortKey(a);
  const kb = sectionSortKey(b);
  return ka[0] - kb[0] || ka[1] - kb[1] || ka[2] - kb[2] || a.crn.localeCompare(b.crn);
}

// ---------- Place and people ----------

export function formatInstructors(instructors) {
  if (!instructors?.length) return f().staff;
  return f().instructorList(instructors.map(f().instructorName));
}

// "In person · Emeritus Hall 1610, Santa Rosa", "Public Safety Training Center, room TBA", or
// "Meets online at set times". Returns a list of parts joined with " · " by the caller.
export function formatPlaceParts(section) {
  const fmt = f();
  const parts = [];
  if (section.format === 'in-person') parts.push(fmt.inPerson);
  else if (section.format === 'hyflex') parts.push(fmt.hyflexPlace);
  else if (section.format === 'online' && section.meetings.some((m) => m.live && m.start)) parts.push(fmt.liveOnline);

  if (section.format !== 'online') {
    const places = [];
    let missingRoom = false;
    for (const m of [...section.meetings, ...(section.oneDayMeetings || [])]) {
      if (isOnlineBuilding(m.building) || m.byArrangement || m.building === 'Field Excursion') continue;
      if (!m.building || m.building === 'TBA') {
        if (m.start) missingRoom = true;
        continue;
      }
      const p = fmt.place(m.building, m.room);
      if (!places.includes(p)) places.push(p);
    }
    const campus = section.campus && section.campus !== 'Online' ? fmt.campusShort(section.campus) : null;
    if (places.length) parts.push(fmt.placeWithCampus(fmt.placeList(places), campus ?? ''));
    else if (campus) parts.push(missingRoom ? `${campus}, ${fmt.roomTba}` : campus);
    if (places.length && !campus) parts[parts.length - 1] = fmt.placeList(places);
  }
  return parts;
}

// The section's small detail line: format and place, instructor, and "waitlist full" when it is.
export function sectionDetailLine(section) {
  const parts = [...formatPlaceParts(section), formatInstructors(section.instructors)];
  if (section.status === 'full') parts.push(section.seats?.waitCapacity > 0 ? f().waitlistFull : f().noWaitlist);
  return parts.join(f().sep);
}

// ---------- Seats ----------

const FEW_SEATS = 10;

// { tone: 'open' | 'waitlist' | 'full', label, detail } -> badge "Open · 5 seats left"
export function seatStatus(section) {
  const fmt = f();
  const seats = section.seats || {};
  if (section.status === 'open') {
    const left = Math.max(0, seats.available ?? 0);
    const detail = left === 0 ? null : left <= FEW_SEATS ? fmt.seatsLeft(left) : fmt.seats(left);
    return { tone: 'open', label: fmt.status.open, detail };
  }
  if (section.status === 'waitlist') {
    const waiting = seats.waitCount ?? 0;
    return { tone: 'waitlist', label: fmt.status.waitlist, detail: waiting > 0 ? fmt.waiting(waiting) : fmt.waitlistOpen };
  }
  return { tone: 'full', label: fmt.status.full, detail: null };
}

export function seatText(section) {
  const s = seatStatus(section);
  return s.detail ? `${s.label}${f().sep}${s.detail}` : s.label;
}

export function sectionTags(section) {
  const tags = [];
  if (section.textbookCost === 'zero') tags.push(f().tags.zero);
  if (section.textbookCost === 'low') tags.push(f().tags.low);
  if (section.spanish) tags.push(f().tags.spanish);
  return tags;
}

// ---------- Course ----------

export function formatUnits(course) {
  if (course.noncredit) return f().noncredit;
  const { min, max } = course.units || {};
  if (min == null) return null;
  // Linked labs carry 0 units, which makes a course read "0–5 units"; the lecture's units are what counts.
  if (min === 0 && max > 0) return f().units(max, max);
  return f().units(min, max);
}

// A section's units, in plain words: "3 units", "1–3 units" (variable: the student picks within the
// range), "Noncredit" (0 units). Banner gives linked lectures and labs (CHEM 3B, 12B) "0–5": the
// lecture carries the course's units (the top of the range); the lab says its units count with the
// lecture, so nobody adds them twice. null when Banner gave no units.
// The units a section really carries. Banner lists some lecture sections (CHEM 3B, 12B) as "0–5";
// they are worth the top of the range. One rule for display, the shortlist total and the Units filter.
export function sectionUnitRange(units) {
  const { min, max } = units || {};
  if (min == null && max == null) return null;
  const top = max ?? min;
  return min === 0 && top > 0 ? { min: top, max: top } : { min: min ?? top, max: top };
}

export function formatSectionUnits(section) {
  const { min, max } = section.units || {};
  const linked = /^([AB])\d+$/.exec(section.linked || '');
  if (linked?.[1] === 'B') return f().unitsLab;
  const range = sectionUnitRange({ min, max });
  if (!range) return null;
  if (range.max === 0) return f().unitsNoncredit;
  return f().units(range.min, range.max);
}

// A section's units on its row, only when they say something the course line above doesn't
// ("3 units" twice is noise; a 1–3 unit course's 2-unit section, or a lab, still shows).
export function formatRowUnits(section, course) {
  const units = formatSectionUnits(section);
  if (!units) return null;
  if (units === formatUnits(course)) return null;
  if (course.noncredit && units === f().unitsNoncredit) return null;
  return units;
}

export function formatTransfer(course) {
  const list = ['UC', 'CSU'].filter((x) => course.transfer?.includes(x));
  return list.length ? f().transfers(list) : null;
}

// "Cal-GETC 1A · English composition" for each Cal-GETC area (sometimes spelled "CalGETC").
export function geTags(course) {
  const out = [];
  for (const g of course.ge || []) {
    const m = /^Cal-?GETC Area (\w+)$/.exec(g);
    if (m && !out.some((x) => x.area === m[1])) out.push({ area: m[1], text: f().geTag(m[1], f().geNames[m[1]]) });
  }
  return out.map((x) => x.text);
}

const COURSE_CODE = /^(?:Course Completion of |Completion of )?([A-Z]{2,5} C?\d+[A-Z]?(?:\.\d+)?)\b/;

// "Requires ITAL 1" when the prerequisite names one plain course first; null when there is none or
// it is more involved (placement, "concurrent enrollment", several options): cards stay short and
// the detail page shows the full text.
export function prereqSummary(course) {
  if (!course.prerequisites) return null;
  const body = course.prerequisites.replace(/^.*?Prerequisite:\s*/i, '');
  const m = COURSE_CODE.exec(body);
  const rest = m ? body.slice(m[0].length) : '';
  const simple = m && !/\b(OR|or|and|AND|Concurrent)\b/.test(rest.replace(/with a grade of C or higher/, '').split(/[;.]/)[0]);
  return simple ? f().requires(m[1]) : null;
}
