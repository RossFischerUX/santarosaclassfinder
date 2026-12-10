// Which terms a scheduled run should fetch.

/** Today's date in Pacific Time as "YYYY-MM-DD" (SRJC's dates are local). */
export const pacificToday = (now = new Date()) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' }).format(now);

/** A term has ended once its last class date is before today. Unknown dates have not ended. */
export const hasEnded = (lastClassDate, today) => Boolean(lastClassDate) && lastClassDate < today;

/**
 * @param {{code, description}[]} allTerms  terms Banner lists
 * @param {string} [termCode]                --term: fetch that term whatever its state
 * @param {object} prior                     data/terms.json from the last run
 * @param {string} today                     "YYYY-MM-DD"
 * @returns {{ fetch: object[], skipped: object[] }}
 */
export function planTerms({ allTerms, termCode, prior = {}, today }) {
  if (termCode) return { fetch: allTerms.filter((t) => t.code === termCode), skipped: [] };
  const known = new Map([...(prior.terms ?? []), ...(prior.ended ?? [])].map((t) => [t.code, t]));
  const open = allTerms.filter((t) => !/view only/i.test(t.description));
  const fetch = [];
  const skipped = [];
  for (const t of open) (hasEnded(known.get(t.code)?.lastClassDate, today) ? skipped : fetch).push(t);
  return { fetch, skipped };
}
