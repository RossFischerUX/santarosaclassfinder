// Which terms a scheduled run should fetch.

/** Today's date in Pacific Time as "YYYY-MM-DD" (SRJC's dates are local). */
export const pacificToday = (now = new Date()) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' }).format(now);

/** A term has ended once its last class date is before today. Unknown dates have not ended. */
export const hasEnded = (lastClassDate, today) => Boolean(lastClassDate) && lastClassDate < today;

/** A term has started once its start date (when most sections start) is today or earlier. Unknown dates have not started. */
export const hasStarted = (termStartDate, today) => Boolean(termStartDate) && termStartDate <= today;

/**
 * Students use the site to plan their next term, so a term that is under way is dropped
 * as soon as a later term is open: fetching it would cost a long run for little use.
 * @param {string} code         term code, e.g. "202670"
 * @param {{code}[]} openTerms  terms open for registration
 */
export const hasLaterTerm = (code, openTerms) => openTerms.some((t) => t.code > code);

/** Open terms, as opposed to "(View Only)" ones. */
export const openTerms = (allTerms) => allTerms.filter((t) => !/view only/i.test(t.description));

/** Whether a scheduled run should leave a term out, given its dates. */
export const isPast = ({ code, termStartDate, lastClassDate, open, today }) => {
  if (typeof code !== 'string') throw new TypeError(`isPast needs a term code, got ${typeof code}`);
  return hasEnded(lastClassDate, today) || (hasStarted(termStartDate, today) && hasLaterTerm(code, open));
};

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
  const open = openTerms(allTerms);
  const fetch = [];
  const skipped = [];
  for (const t of open) {
    const k = known.get(t.code) ?? {};
    (isPast({ code: t.code, termStartDate: k.termStartDate, lastClassDate: k.lastClassDate, open, today }) ? skipped : fetch).push(t);
  }
  return { fetch, skipped };
}

/**
 * The lists terms.json keeps after a run: `terms` for the site, `past` for terms to skip.
 * Terms not fetched this run keep their entries, so a single-term run doesn't drop the others.
 * A scheduled run moves past terms out of `terms`; a term is never in both lists.
 * @param {object[]} index        terms written this run
 * @param {object[]} past         terms this run found to be past
 * @param {{terms, past}} prior   the last run's lists
 * @param {boolean} singleTerm    --term run: leave the other entries as they were
 */
export function mergeTermLists({ index, past, prior, singleTerm, open, today }) {
  const byCode = (a, b) => b.code.localeCompare(a.code);
  const brief = ({ code, description, termStartDate, lastClassDate }) => ({ code, description, termStartDate, lastClassDate });
  const written = new Set(index.map((t) => t.code));
  // Past for this run: found past now, or listed as past last time and not fetched since.
  const known = new Set([...past, ...prior.past].map((t) => t.code).filter((c) => !written.has(c)));
  const isPastNow = (p) =>
    known.has(p.code) || (!singleTerm && isPast({ code: p.code, termStartDate: p.termStartDate, lastClassDate: p.lastClassDate, open, today }));

  const carried = prior.terms.filter((p) => !written.has(p.code));
  const terms = [...index, ...carried.filter((p) => !isPastNow(p))].sort(byCode);
  const pastList = [
    ...past,
    ...prior.past.filter((p) => !written.has(p.code) && !past.some((e) => e.code === p.code)),
    ...carried.filter((p) => !known.has(p.code) && isPastNow(p)).map(brief),
  ].sort(byCode);
  return { terms, past: pastList };
}
