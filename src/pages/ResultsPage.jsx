import { useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { t } from '../strings/index.js';
import { useTermData } from '../data/TermData.jsx';
import { ageParts, isStale } from '../lib/freshness.js';
import { useNow } from '../lib/useNow.js';
import { termBounds } from '../lib/format.js';
import { compareCourses, defaultOrder, parseTopics, searchCourses, searchIndexFor } from '../lib/search.js';
import {
  DEFAULT_FILTERS,
  applyFilters,
  filterChips,
  filtersFromParams,
  filtersKey,
  filtersToEntries,
  sanitizeFilters,
  sortHits,
  termOptions,
  toQueryString,
} from '../lib/filters.js';
import { ErrorState, LoadingState } from '../components/LoadStates.jsx';
import StaleBanner from '../components/StaleBanner.jsx';
import SearchBox from '../components/SearchBox.jsx';
import { FilterIcon } from '../components/Icons.jsx';
import CourseList from '../components/CourseList.jsx';
import DescriptionMatches from '../components/DescriptionMatches.jsx';
import AppliedFilters from '../components/AppliedFilters.jsx';
import FilterSheet from '../components/FilterSheet.jsx';
import NoSetTimesBox from '../components/NoSetTimesBox.jsx';
import SortSelect from '../components/SortSelect.jsx';
import NoResults from '../components/NoResults.jsx';
import { explainNoMatches, explainNoResults } from '../lib/noResults.js';
import { useAnnounce } from '../components/Announcer.jsx';
import { trackSearch } from '../lib/analytics.js';
import { useDocumentTitle } from '../lib/useDocumentTitle.js';
import { useDesktop } from '../data/Desktop.jsx';
import FilterPanel from '../components/desktop/FilterPanel.jsx';

const TYPING_ANNOUNCE_DELAY = 800; // after typing stops (design/README.md)
const FILTER_ANNOUNCE_DELAY = 500; // after the last filter change

const sectionCount = (hits) => hits.reduce((sum, h) => sum + (h.sections ?? h.course.sections).length, 0);

// Everything the results show lives in the address, so Back and shared links restore it:
// ?q=psychology,+sociology&days=tue,thu&time=evening&open=1&sort=time (src/lib/filters.js).
// The search box keeps chips (finished topics) and a draft (the text still being typed).
function useResultsState() {
  const location = useLocation();
  const navigate = useNavigate();
  const params = useMemo(() => new URLSearchParams(location.search), [location.search]);
  const q = params.get('q') ?? '';
  const { filters, sort } = useMemo(() => filtersFromParams(params), [params]);
  const written = useRef(q);
  const [box, setBox] = useState(() => ({ topics: parseTopics(q), draft: '' }));

  // A change we didn't make (Back, Forward, a link): every topic in the address becomes a chip.
  useEffect(() => {
    if (q !== written.current) {
      written.current = q;
      setBox({ topics: parseTopics(q), draft: '' });
    }
  }, [q]);

  // `how` (search, filter, sort) marks a change someone made here, for the "Searched" event.
  const write = (next, { replace = false, how } = {}) => {
    const s = { q, filters, sort, ...next };
    const search = toQueryString([['q', s.q], ...filtersToEntries(s.filters, s.sort)]);
    if (search === location.search) return;
    if (how) trackSearch(how);
    navigate({ search }, { replace });
  };

  const updateSearch = ({ topics, draft, push = false }) => {
    setBox({ topics, draft });
    const next = [...topics, draft.trim()].filter(Boolean).join(', ');
    if (next === q) return;
    // New topics and removals are history steps; typing within a topic replaces the current entry,
    // except the first keystroke from an empty search, so Back returns to the full list.
    written.current = next;
    write({ q: next }, { replace: !push && q !== '', how: 'search' });
  };

  // Replace the whole search at once (a no-results fix, Clear search): one history step.
  const replaceSearch = (topics, nextFilters) => {
    setBox({ topics, draft: '' });
    const next = topics.join(', ');
    written.current = next;
    write(nextFilters ? { q: next, filters: nextFilters } : { q: next });
  };

  return {
    ...box,
    q,
    replaceSearch,
    filters,
    sort,
    updateSearch,
    setFilters: (f) => write({ filters: f }, { how: 'filter' }), // each applied change is a history step
    setSort: (s) => write({ sort: s }, { replace: true, how: 'sort' }),
  };
}

export default function ResultsPage() {
  const { status, term, termInfo, error, retry } = useTermData();
  const now = useNow();
  const announce = useAnnounce();
  const state = useResultsState();
  const termName = term?.termDescription ?? termInfo?.description;
  const searchTopics = useMemo(() => parseTopics(state.q), [state.q]);
  const deferredTopics = useDeferredValue(searchTopics);
  const [sheetOpen, setSheetOpen] = useState(false);
  const filtersButton = useRef(null);
  const band = useRef(null);
  const { desktop } = useDesktop();
  // A no-results suggestion hovered or focused: the panel outlines the filter it changes.
  const [suggest, setSuggest] = useState(null);
  useDocumentTitle(null);

  // The index is only needed once someone searches. Build it in idle time after the list shows (or
  // right away when the page opens with a search), once per term.
  const [warm, setWarm] = useState(false);
  useEffect(() => {
    if (!term) return undefined;
    const idle = window.requestIdleCallback ?? ((fn) => setTimeout(fn, 200));
    const cancel = window.cancelIdleCallback ?? clearTimeout;
    const id = idle(() => setWarm(true));
    return () => cancel(id);
  }, [term]);
  const needIndex = Boolean(term) && (warm || deferredTopics.length > 0);
  const index = useMemo(() => {
    if (!needIndex) return null;
    const ix = searchIndexFor(term);
    if (import.meta.env?.DEV) console.info(`[search] index for ${term.term}: ${term.courses.length} courses in ${ix.buildMs.toFixed(1)} ms`);
    return ix;
  }, [term, needIndex]);
  const bounds = useMemo(() => (term ? termBounds(term.courses) : null), [term]);
  const options = useMemo(() => (term ? termOptions(term.courses) : null), [term]);
  const allCourses = useMemo(
    () => (term ? defaultOrder(term.courses).map((course) => ({ course, topics: [] })) : null),
    [term],
  );

  const results = useMemo(() => {
    if (!term) return null;
    if (!deferredTopics.length) return { main: allCourses, description: [], perTopic: [] };
    const r = searchCourses(index, deferredTopics);
    // Only description matches: show them as the results rather than a dead end.
    if (!r.main.length && r.description.length) return { ...r, main: r.description, description: [], onlyDescription: true };
    return r;
  }, [term, index, allCourses, deferredTopics]);

  // Filters from the address, minus anything this term doesn't have. fKey is a stable string for it.
  const fKey = filtersKey(options ? sanitizeFilters(state.filters, options) : state.filters);
  const filters = useMemo(
    () => (options ? sanitizeFilters(state.filters, options) : state.filters),
    [fKey, options], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const filtered = useMemo(() => {
    if (!results) return null;
    const r = applyFilters(results.main, filters);
    return {
      ...r,
      main: sortHits(r.main, state.sort, compareCourses),
      noSetTimes: sortHits(r.noSetTimes, state.sort, compareCourses),
      description: applyFilters(results.description, filters).main,
    };
  }, [results, filters, state.sort]);

  const chips = useMemo(() => filterChips(filters, options), [filters, options]);
  const linkSearch = toQueryString(filtersToEntries(filters));
  const countsText = filtered ? t.results.counts({ courses: filtered.main.length, sections: sectionCount(filtered.main) }) : '';
  const topicsKey = deferredTopics.join('\n');
  const listKey = `${topicsKey}|${fKey}|${state.sort}`;
  // Spec "Motion": applying filters cross-fades the results (not typing; none with reduced motion).
  // The lists remount on a new listKey, so a fade class set at mount plays once.
  const filterKey = `${fKey}|${state.sort}`;
  const lastFilterKey = useRef(filterKey);
  const fadeResults = lastFilterKey.current !== filterKey;
  useEffect(() => {
    lastFilterKey.current = filterKey;
  }, [filterKey]);
  const searching = deferredTopics.length > 0;
  const searchFoundNothing = searching && results?.main.length === 0;
  const nothingShown = Boolean(filtered) && (searchFoundNothing || filtered.totals.sections === 0);

  // What didn't match and the one-change fixes (src/lib/noResults.js), only when nothing shows.
  const noResults = useMemo(() => {
    if (!nothingShown) return null;
    if (searchFoundNothing) {
      return explainNoMatches({ topics: deferredTopics, filters, search: (topics) => searchCourses(index, topics).main });
    }
    return explainNoResults({ hits: results.main, allHits: allCourses, filters, options, topics: deferredTopics });
  }, [nothingShown, searchFoundNothing, deferredTopics, filters, index, results, allCourses, options]);

  // Read the count (only the count) once typing or filter changes settle; not on first load (the
  // load message covers that).
  const announced = useRef(null);
  useEffect(() => {
    if (!filtered) return;
    const key = { topics: topicsKey, filters: fKey };
    const last = announced.current;
    announced.current = key;
    if (!last || (last.topics === key.topics && last.filters === key.filters)) return;
    const text = searchFoundNothing ? t.results.noMatches(deferredTopics) : filtered.totals.sections ? countsText : t.filters.noResults;
    announce(text, { delay: last.topics !== key.topics ? TYPING_ANNOUNCE_DELAY : FILTER_ANNOUNCE_DELAY });
  }, [topicsKey, fKey, filtered, countsText, announce, deferredTopics, searchFoundNothing]);

  // Things scrolled to (skip links, focused headings) land below the sticky search band, however
  // tall its chips make it, and below the header when it's showing (phones, SiteHeader).
  const padFor = (el) => `calc(${el.offsetHeight + 8}px + var(--header-pad, 0px))`;
  useLayoutEffect(() => {
    const el = band.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(() => {
      document.documentElement.style.scrollPaddingTop = padFor(el);
    });
    ro.observe(el);
    return () => {
      ro.disconnect();
      document.documentElement.style.scrollPaddingTop = '';
    };
  }, []);

  // Below desktop, once the band sticks under the header it drops its hint ("Use commas…"), so less of
  // the screen stays covered. The band keeps its height in the page (a bottom margin stands in for the
  // hint), so nothing below it moves when it sticks or unsticks.
  useEffect(() => {
    const el = band.current;
    if (!el || desktop) return undefined;
    let frame = 0;
    let stuck = false;
    const check = () => {
      frame = 0;
      const hint = el.querySelector('.search-box__hint');
      const style = getComputedStyle(el);
      const stickAt = parseFloat(style.top) || 0;
      // Where the band would be if it weren't sticky: it's the first thing in <main>.
      const main = el.parentElement;
      const natural = main.getBoundingClientRect().top + parseFloat(getComputedStyle(main).paddingTop) + parseFloat(style.marginTop);
      const next = window.scrollY > 0 && natural < stickAt - 0.5;
      if (next === stuck || !hint) return;
      if (next) {
        const before = el.offsetHeight;
        el.classList.add('is-stuck');
        el.style.marginBottom = `${before - el.offsetHeight}px`;
      } else {
        el.classList.remove('is-stuck');
        el.style.marginBottom = '';
      }
      stuck = next;
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(check); };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    check();
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      el.classList.remove('is-stuck');
      el.style.marginBottom = '';
    };
  }, [desktop]);

  // After a filter change the results start from the top of the list (Ross's review): when the view
  // was already below the top of the results, it goes back to the results heading; when the top was
  // in view, the page doesn't move at all. Measured before the change, applied right after it (before
  // paint), for every way filters change: the desktop panel, the chips, Clear all, the phone sheet.
  // Focus stays where it was (the control used, or where the chip code sends it).
  const toResultsTop = useRef(false);
  const resultsTop = () => document.querySelector('.result-summary, .no-results') ?? null;
  const noteScroll = () => {
    const top = resultsTop();
    const bandBottom = band.current?.getBoundingClientRect().bottom ?? 0;
    toResultsTop.current = Boolean(top) && top.getBoundingClientRect().top < bandBottom - 1;
  };
  useLayoutEffect(() => {
    const go = toResultsTop.current;
    toResultsTop.current = false;
    if (!go) return;
    // The chips row may have just changed the band's height: update the padding before scrolling.
    if (band.current) document.documentElement.style.scrollPaddingTop = padFor(band.current);
    resultsTop()?.scrollIntoView({ block: 'start' });
  }, [fKey]);

  // Focus that has to wait until the new filters are on screen (the control that was used is gone).
  const pendingFocus = useRef(null);
  const setFilters = (f, focus) => {
    noteScroll();
    pendingFocus.current = focus ?? null;
    state.setFilters(f);
  };
  const focusResults = () => document.getElementById('results')?.focus();
  // Runs once the change is on screen: filters apply at once, a new search after the deferred
  // render (topicsKey), so the heading being focused is the one that stays.
  useEffect(() => {
    const focus = pendingFocus.current;
    pendingFocus.current = null;
    focus?.();
  }, [fKey, topicsKey]);

  // Desktop panel: filters apply live; focus stays on the checkbox or tile that was used.
  const applyLive = (next) => {
    noteScroll();
    state.setFilters(next);
  };
  const applySheet = (next) => {
    noteScroll();
    state.setFilters(next);
  };

  // The suggestion outline goes when the no-results state does.
  useEffect(() => {
    if (!nothingShown) setSuggest(null);
  }, [nothingShown]);

  const clearAll = () => setFilters(DEFAULT_FILTERS, focusResults);
  // A no-results suggestion: one change, then focus on the results heading (design/README.md).
  const applyFix = (fix) => {
    noteScroll();
    pendingFocus.current = focusResults;
    if (fix.topics) state.replaceSearch(fix.topics);
    else state.setFilters(fix.filters);
  };
  const clearSearch = () => {
    pendingFocus.current = focusResults;
    state.replaceSearch([], DEFAULT_FILTERS);
  };

  const fresh = term ? ageParts(term.fetchedAt, now) : null;
  const labelFor = (hit) => {
    if (results?.onlyDescription) return t.results.mentions(hit.topics);
    return deferredTopics.length > 1 ? t.results.matches(hit.topics) : null;
  };

  const filtersButtonEl = (
    <button
      type="button"
      className="filters-button"
      aria-haspopup="dialog"
      ref={filtersButton}
      disabled={status !== 'ready'}
      onClick={() => setSheetOpen(true)}
    >
      <FilterIcon />
      {t.filters.button}
      {chips.length > 0 && (
        <>
          <span className="filters-button__count" aria-hidden="true">{chips.length}</span>
          <span className="visually-hidden">{t.filters.buttonCount(chips.length)}</span>
        </>
      )}
    </button>
  );

  return (
    <>
      <h1 className="visually-hidden">
        {termName ? (searching ? t.results.searchHeading(termName) : t.results.heading(termName)) : t.siteName}
      </h1>
      <div className="search-band" ref={band}>
        <SearchBox topics={state.topics} draft={state.draft} onChange={state.updateSearch} after={desktop ? null : filtersButtonEl} />
        <AppliedFilters chips={chips} filters={filters} onChange={setFilters} onClearAll={clearAll} />
      </div>
      {status === 'loading' && <LoadingState termName={termName} />}
      {status === 'error' && <ErrorState error={error} onRetry={retry} />}
      {status === 'ready' && filtered && (
        <>
          {isStale(term.fetchedAt, now) && <StaleBanner fetchedAt={term.fetchedAt} now={now} />}
          {noResults ? (
            <NoResults
              info={noResults}
              topics={deferredTopics}
              hasFilters={chips.length > 0}
              onFix={applyFix}
              onClearAll={clearAll}
              onClearSearch={clearSearch}
              onPreview={desktop ? setSuggest : undefined}
            />
          ) : (
            <>
              <div className="result-summary">
                <div className="result-summary__text">
                  <h2 className="result-count" id="results" tabIndex={-1}>{countsText}</h2>
                  <p className="result-count__fresh">
                    {deferredTopics.length > 1 && !results.onlyDescription && chips.length === 0
                      ? `${t.results.topicCounts(results.perTopic)}${t.format.sep}${t.results.seatsAsOfLower(fresh)}`
                      : t.results.seatsAsOf(fresh)}
                  </p>
                </div>
                <SortSelect value={state.sort} searching={searching} onChange={state.setSort} />
              </div>
              <CourseList key={listKey} fade={fadeResults} hits={filtered.main} bounds={bounds} labelFor={labelFor} linkSearch={linkSearch} />
            </>
          )}
          {filtered.noSetTimes.length > 0 && (
            <NoSetTimesBox key={`n-${listKey}`} fade={fadeResults} hits={filtered.noSetTimes} box={filtered.box} bounds={bounds} linkSearch={linkSearch} />
          )}
          {filtered.description.length > 0 && (
            <DescriptionMatches key={`d-${listKey}`} hits={filtered.description} bounds={bounds} linkSearch={linkSearch} />
          )}
        </>
      )}
      {desktop && results && options && (
        <FilterPanel
          filters={filters}
          hits={results.main}
          options={options}
          onChange={applyLive}
          total={filtered ? sectionCount(filtered.main) : 0}
          chipsCount={chips.length}
          highlight={nothingShown ? suggest : null}
        />
      )}
      {sheetOpen && !desktop && results && (
        <FilterSheet
          initial={filters}
          hits={results.main}
          options={options}
          onApply={applySheet}
          onClose={() => setSheetOpen(false)}
          returnFocusRef={filtersButton}
        />
      )}
    </>
  );
}
