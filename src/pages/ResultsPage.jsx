import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { t } from '../strings/index.js';
import { useTermData } from '../data/TermData.jsx';
import { ageParts, isStale } from '../lib/freshness.js';
import { useNow } from '../lib/useNow.js';
import { termBounds } from '../lib/format.js';
import { defaultOrder, parseTopics, searchCourses, searchIndexFor } from '../lib/search.js';
import { ErrorState, LoadingState } from '../components/LoadStates.jsx';
import StaleBanner from '../components/StaleBanner.jsx';
import SearchBox from '../components/SearchBox.jsx';
import CourseList from '../components/CourseList.jsx';
import DescriptionMatches from '../components/DescriptionMatches.jsx';
import { useAnnounce } from '../components/Announcer.jsx';
import { useDocumentTitle } from '../lib/useDocumentTitle.js';

const COUNT_ANNOUNCE_DELAY = 800; // after typing stops (design/README.md)

const sectionCount = (hits) => hits.reduce((sum, h) => sum + h.course.sections.length, 0);

// The search box state lives in the URL (?q=psychology, sociology) so Back and shared links work.
// Chips are the finished topics; the draft is the text still being typed (the last part of q).
function useSearchState() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const written = useRef(q);
  const [state, setState] = useState(() => ({ topics: parseTopics(q), draft: '' }));

  // A change we didn't make (Back, Forward, a link): every topic in the address becomes a chip.
  useEffect(() => {
    if (q !== written.current) {
      written.current = q;
      setState({ topics: parseTopics(q), draft: '' });
    }
  }, [q]);

  const update = ({ topics, draft, push = false }) => {
    setState({ topics, draft });
    const next = [...topics, draft.trim()].filter(Boolean).join(', ');
    if (next === q) return;
    // New topics and removals are history steps; typing within a topic replaces the current entry,
    // except the first keystroke from an empty search, so Back returns to the full list.
    const replace = !push && q !== '';
    written.current = next;
    setParams(next ? { q: next } : {}, { replace });
  };

  return { ...state, q, update };
}

export default function ResultsPage() {
  const { status, term, termInfo, error, retry } = useTermData();
  const now = useNow();
  const announce = useAnnounce();
  const search = useSearchState();
  const termName = term?.termDescription ?? termInfo?.description;
  const searchTopics = useMemo(() => parseTopics(search.q), [search.q]);
  const deferredTopics = useDeferredValue(searchTopics);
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

  const countsText = results ? t.results.counts({ courses: results.main.length, sections: sectionCount(results.main) }) : '';
  const key = deferredTopics.join('\n');

  // Read the count once typing settles; not on first load (the load message covers that).
  const announcedKey = useRef(null);
  useEffect(() => {
    if (!results) return;
    if (announcedKey.current === null) {
      announcedKey.current = key;
      return;
    }
    if (announcedKey.current === key) return;
    announcedKey.current = key;
    announce(results.main.length ? countsText : t.results.noMatches(deferredTopics), { delay: COUNT_ANNOUNCE_DELAY });
  }, [key, results, countsText, announce, deferredTopics]);

  const searching = deferredTopics.length > 0;
  const fresh = term ? ageParts(term.fetchedAt, now) : null;
  const labelFor = (hit) => {
    if (results?.onlyDescription) return t.results.mentions(hit.topics);
    return deferredTopics.length > 1 ? t.results.matches(hit.topics) : null;
  };

  return (
    <>
      <h1 className="visually-hidden">
        {termName ? (searching ? t.results.searchHeading(termName) : t.results.heading(termName)) : t.siteName}
      </h1>
      <div className="search-band">
        <SearchBox topics={search.topics} draft={search.draft} onChange={search.update} />
      </div>
      {status === 'loading' && <LoadingState termName={termName} />}
      {status === 'error' && <ErrorState error={error} onRetry={retry} />}
      {status === 'ready' && results && (
        <>
          {isStale(term.fetchedAt, now) && <StaleBanner fetchedAt={term.fetchedAt} now={now} />}
          <div className="result-summary">
            <h2 className="result-count" id="results" tabIndex={-1}>{countsText}</h2>
            <p className="result-count__fresh">
              {deferredTopics.length > 1 && !results.onlyDescription
                ? `${t.results.topicCounts(results.perTopic)}${t.format.sep}${t.results.seatsAsOfLower(fresh)}`
                : t.results.seatsAsOf(fresh)}
            </p>
          </div>
          {searching && results.main.length === 0 ? (
            // The full no-results page (which topic to drop, one-change fixes) is build task 7.
            <div className="no-matches">
              <p className="no-matches__title">{t.results.noMatches(deferredTopics)}</p>
              <p>{t.results.noMatchesHint}</p>
            </div>
          ) : (
            <CourseList key={key} hits={results.main} bounds={bounds} labelFor={labelFor} />
          )}
          {results.description.length > 0 && (
            <DescriptionMatches key={`d-${key}`} hits={results.description} bounds={bounds} />
          )}
        </>
      )}
    </>
  );
}
