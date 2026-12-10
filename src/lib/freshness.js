// How old the seat data is, in words students can act on. Times are shown in Pacific time,
// SRJC's time zone, whatever the visitor's device is set to.

export const STALE_AFTER_MS = 24 * 60 * 60 * 1000;
export const TIME_ZONE = 'America/Los_Angeles';

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export function ageMs(fetchedAt, now = Date.now()) {
  return Math.max(0, now - Date.parse(fetchedAt));
}

// Over 24 hours old is stale (exactly 24 h is not).
export function isStale(fetchedAt, now = Date.now()) {
  return ageMs(fetchedAt, now) > STALE_AFTER_MS;
}

// { unit: 'min' | 'h' | 'day', n } — strings.js turns this into words.
export function ageParts(fetchedAt, now = Date.now()) {
  const ms = ageMs(fetchedAt, now);
  if (ms < HOUR) return { unit: 'min', n: Math.max(1, Math.floor(ms / MINUTE)) };
  if (ms < DAY) return { unit: 'h', n: Math.floor(ms / HOUR) };
  return { unit: 'day', n: Math.floor(ms / DAY) };
}

function calendarDay(date, timeZone) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' })
    .formatToParts(date)
    .reduce((o, p) => ({ ...o, [p.type]: p.value }), {});
  return Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day)) / DAY;
}

// { when: 'today' | 'yesterday' | 'weekday' | 'date', weekday, date, time } in Pacific time.
export function updateParts(fetchedAt, now = Date.now(), { locale = 'en-US', timeZone = TIME_ZONE } = {}) {
  const at = new Date(fetchedAt);
  const daysAgo = calendarDay(new Date(now), timeZone) - calendarDay(at, timeZone);
  const time = new Intl.DateTimeFormat(locale, { timeZone, hour: 'numeric', minute: '2-digit' }).format(at);
  const weekday = new Intl.DateTimeFormat(locale, { timeZone, weekday: 'long' }).format(at);
  const date = new Intl.DateTimeFormat(locale, { timeZone, month: 'short', day: 'numeric' }).format(at);
  const when = daysAgo <= 0 ? 'today' : daysAgo === 1 ? 'yesterday' : daysAgo < 7 ? 'weekday' : 'date';
  return { when, weekday, date, time };
}
