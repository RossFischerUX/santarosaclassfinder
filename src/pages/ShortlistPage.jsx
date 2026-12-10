import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { t } from '../strings/index.js';
import { useTermData } from '../data/TermData.jsx';
import { useShortlist } from '../data/Shortlist.jsx';
import { useDocumentTitle } from '../lib/useDocumentTitle.js';
import { useNow } from '../lib/useNow.js';
import { ageParts, isStale } from '../lib/freshness.js';
import { compareSections, termBounds } from '../lib/format.js';
import {
  buildShareHash, conflictMap, crnsOf, findConflicts, overlapPhrase, parseShareHash, sameCrns, unitsTotal,
} from '../lib/shortlist.js';
import { LoadingState } from '../components/LoadStates.jsx';
import StaleBanner from '../components/StaleBanner.jsx';
import { useWeekHighlight } from '../components/shortlist/useWeekHighlight.js';
import WeekGrid from '../components/shortlist/WeekGrid.jsx';
import ShortlistRow from '../components/shortlist/ShortlistRow.jsx';
import RegisterChecklist from '../components/shortlist/RegisterChecklist.jsx';
import ShareButton from '../components/shortlist/ShareButton.jsx';
import { WarningIcon } from '../components/Icons.jsx';

const coursePath = (code) => `/course/${encodeURIComponent(code)}`;
const linkOf = (s) => /^([AB])(\d+)$/.exec(s?.linked || '');

// "Lab for lecture CRN 31296" / "Lecture for lab CRN 31354" between saved linked sections.
function linkedNote(entry, all) {
  const m = linkOf(entry.section);
  if (!m) return null;
  const set = all.filter((e) => e.code === entry.code && e.crn !== entry.crn && linkOf(e.section)?.[2] === m[2]);
  if (m[1] === 'B') {
    const lecture = set.find((e) => linkOf(e.section)[1] === 'A');
    return lecture ? t.shortlist.labFor(lecture.crn) : null;
  }
  const labs = set.filter((e) => linkOf(e.section)[1] === 'B').map((e) => e.crn);
  return labs.length ? t.shortlist.lectureFor(labs) : null;
}

// The shortlist page (build task 6; shortlist.png and the states.png panels). The address keeps
// the list: /schedule#term=202730&crns=31855,31487. Opening a link whose CRNs differ from this
// browser's list shows that list as "shared with you" and never overwrites your own.
export default function ShortlistPage() {
  useDocumentTitle(t.shortlist.docTitle);
  const sl = useShortlist();
  const { status, term, termInfo, index, selectTerm, retry } = useTermData();
  const now = useNow();
  const termName = termInfo?.description ?? '';
  const bounds = useMemo(() => (sl.liveData ? termBounds(sl.liveData.courses) : null), [sl.liveData]);

  // ---- Shared links ----
  const [link, setLink] = useState(() => parseShareHash(window.location.hash));
  // 'own' | 'ask' (shared panel with Add to mine / Just view) | 'view' (looking at the shared list)
  const [mode, setMode] = useState(null);
  useEffect(() => {
    const onHash = () => {
      setLink(parseShareHash(window.location.hash));
      setMode(null);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const linkTermOpen = link && index?.terms.some((x) => x.code === link.term);
  // Open the link's term when it isn't the one selected.
  useEffect(() => {
    if (link && linkTermOpen && termInfo && termInfo.code !== link.term && status !== 'loading') selectTerm(link.term);
  }, [link, linkTermOpen, termInfo, status, selectTerm]);

  // Decide once the link's term is the one loaded.
  useEffect(() => {
    if (mode) return;
    if (!link) return setMode('own');
    if (index && !linkTermOpen) return setMode('own');
    if (termInfo?.code !== link.term) return;
    setMode(sameCrns(link.crns, crnsOf(sl.items)) ? 'own' : 'ask');
  }, [mode, link, index, linkTermOpen, termInfo, sl.items]);

  const shared = mode === 'ask' || mode === 'view';
  // A checklist row hovered or focused: its blocks stand out on the week.
  const { highlight, rowProps } = useWeekHighlight();

  // The address follows your own list (replaceState: no history steps), so copying it shares it.
  const ownCrns = crnsOf(sl.items);
  useEffect(() => {
    if (mode !== 'own' || !sl.termCode) return;
    const url = `/schedule${buildShareHash(sl.termCode, ownCrns)}`;
    if (`${window.location.pathname}${window.location.hash}` !== url) window.history.replaceState(window.history.state, '', url);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, sl.termCode, ownCrns.join(',')]);

  // ---- The list shown: yours, or the shared one ----
  const sharedEntries = useMemo(() => {
    if (!shared || !link) return [];
    return link.crns.map((crn) => {
      const hit = sl.sectionsByCrn.get(crn);
      return hit
        ? { crn, code: hit.course.id, title: hit.course.title, course: hit.course, section: hit.section, live: true, cancelled: false, change: null }
        : { crn, code: t.section.crn(crn), title: t.shortlist.notInSchedule, course: null, section: { crn, meetings: [] }, live: false, cancelled: true, change: null };
    });
  }, [shared, link, sl.sectionsByCrn]);
  const sharedActive = useMemo(() => sharedEntries.filter((e) => !e.cancelled), [sharedEntries]);
  const sharedConflicts = useMemo(() => findConflicts(sharedActive), [sharedActive]);

  const entries = shared ? sharedEntries : sl.entries;
  const active = shared ? sharedActive : sl.active;
  const conflicts = shared ? sharedConflicts : sl.conflicts;
  const byCrn = useMemo(() => (shared ? conflictMap(sharedConflicts) : sl.conflictsByCrn), [shared, sharedConflicts, sl.conflictsByCrn]);

  // Conflicting sections first, then by time.
  const ordered = useMemo(
    () => [...entries].sort((a, b) => (byCrn.has(b.crn) ? 1 : 0) - (byCrn.has(a.crn) ? 1 : 0) || compareSections(a.section, b.section)),
    [entries, byCrn],
  );

  // ---- Remove with Undo; focus goes to the next row ----
  const rowRefs = useRef(new Map());
  const headingRef = useRef(null);
  const [undo, setUndo] = useState(null);
  const focusAfter = useRef(null);
  useEffect(() => {
    const target = focusAfter.current;
    if (!target) return;
    focusAfter.current = null;
    (target === 'heading' ? headingRef.current : rowRefs.current.get(target) ?? headingRef.current)?.focus();
  });

  const removeRow = (crn) => {
    const at = ordered.findIndex((e) => e.crn === crn);
    const result = sl.remove(crn);
    const gone = new Set(result.removed.map((r) => r.item.crn));
    const next = ordered.slice(at + 1).find((e) => !gone.has(e.crn)) ?? [...ordered.slice(0, at)].reverse().find((e) => !gone.has(e.crn));
    focusAfter.current = next ? next.crn : 'heading';
    setUndo(result);
  };
  // Removed from the phone week's group list: the list stays open (focus stays in it), Undo shows.
  const removeFromWeek = (crn) => setUndo(sl.remove(crn));
  const undoRemove = () => {
    sl.restore(undo.removed);
    focusAfter.current = undo.removed[0]?.item.crn ?? 'heading';
    setUndo(null);
  };

  // ---- Shared panel actions ----
  const addToMine = () => {
    sl.addShared(link.crns);
    setMode('own');
    focusAfter.current = 'heading';
  };
  const showMine = () => {
    setMode('own');
    focusAfter.current = 'heading';
  };

  const units = unitsTotal(active.map((e) => e.section));
  const fresh = sl.liveData ? t.results.seatsAsOfLower(ageParts(sl.liveData.fetchedAt, now)) : null;
  const changed = shared ? [] : sl.entries.filter((e) => e.change);
  const empty = !shared && sl.items.length === 0;
  // Until the terms list is in, we don't know which term's list to show.
  const waiting = mode === null || (!termInfo && status !== 'error') || (status === 'loading' && (shared || (link && !sl.items.length)));

  const undoBar = undo && !shared && (
    <p className="undo-bar">
      <span>{t.shortlist.removed(undo.codes)}</span>
      <span aria-hidden="true">{t.format.sep}</span>
      <button type="button" className="link-button undo-bar__button" onClick={undoRemove} aria-label={t.shortlist.undoLabel(undo.codes)}>
        {t.shortlist.undo}
      </button>
    </p>
  );

  // Desktop: the checklist sits beside the week and list (desktop-shortlist); phones: below them.
  const split = !waiting && !empty;

  return (
    <div className={`sl-page${split ? ' sl-page--split' : ''}`}>
      <div className="sl-page__main">
      <div className="sl-page__head">
        <h1 className="sl-page__title" ref={headingRef} tabIndex={-1}>{shared ? t.shortlist.sharedTitle : t.shortlist.title}</h1>
        {!empty && !waiting && (
          <p className="sl-page__summary">
            {t.shortlist.summary({
              termName,
              sections: shared ? active.length : sl.count,
              units: units.max > 0 ? t.shortlist.units(units) : null,
              fresh,
            })}
          </p>
        )}
      </div>

      {waiting && <LoadingState termName={termName} />}

      {!waiting && (
        <>
          {sl.otherTerms.length > 0 && !shared && (
            <div className="sl-notice">
              {sl.otherTerms.map((o) => (
                <p key={o.code}>
                  {t.shortlist.differentTerm(termName, o.count, o.name)}{' '}
                  <button type="button" className="link-button" onClick={() => selectTerm(o.code)}>{t.shortlist.openTerm(o.name)}</button>
                </p>
              ))}
            </div>
          )}

          {link && index && !linkTermOpen && <p className="sl-notice">{t.shortlist.sharedOtherTerm}</p>}

          {status === 'error' && !shared && sl.items.length > 0 && (
            <div className="sl-notice">
              <p>{t.shortlist.offline}</p>
              <button type="button" className="link-button" onClick={retry}>{t.error.retry}</button>
            </div>
          )}
          {term && isStale(term.fetchedAt, now) && <StaleBanner fetchedAt={term.fetchedAt} now={now} />}

          {mode === 'ask' && (
            // The H1 already says "Shortlist shared with you", so the panel has no heading of its own.
            <section className="shared-panel" aria-label={t.shortlist.sharedTitle}>
              <p className="shared-panel__body">{t.shortlist.sharedBody(link.crns.length, termName)}</p>
              <div className="button-row">
                <button type="button" className="button button--primary" onClick={addToMine}>{t.shortlist.addToMine}</button>
                <button type="button" className="button button--secondary" onClick={() => setMode('view')}>{t.shortlist.justView}</button>
              </div>
            </section>
          )}
          {mode === 'view' && (
            <div className="sl-notice sl-notice--plain">
              <p>{t.shortlist.viewingShared(link.crns.length)}</p>
              <div className="button-row">
                <button type="button" className="button button--primary" onClick={addToMine}>{t.shortlist.addToMine}</button>
                <button type="button" className="button button--secondary" onClick={showMine}>{t.shortlist.backToMine}</button>
              </div>
            </div>
          )}

          {empty && undoBar}

          {changed.length > 0 && (
            <section className="sl-warning" aria-labelledby="changed-title">
              <h2 className="sl-warning__title" id="changed-title"><WarningIcon size={20} />{t.shortlist.changedTitle(changed.length)}</h2>
              <ul className="sl-warning__list">
                {changed.map((e) => (
                  <li key={e.crn}>
                    {e.change.kind === 'cancelled' && (
                      <>
                        {t.shortlist.changedCancelled(e.code, e.crn)}{' '}
                        {sl.liveData?.courses.some((c) => c.id === e.code) && (
                          <Link to={coursePath(e.code)}>{t.shortlist.seeOther(e.code)}</Link>
                        )}
                      </>
                    )}
                    {e.change.kind === 'full' && t.shortlist.changedFull(e.code, e.crn, e.change.waitCount)}
                    {e.change.kind === 'waitlist' && t.shortlist.changedWaitlist(e.code, e.crn, e.change.waitCount)}
                    {e.change.kind === 'times' && t.shortlist.changedTimes(e.code, e.crn)}
                  </li>
                ))}
              </ul>
              {changed.some((e) => e.change.kind !== 'cancelled') && (
                <button type="button" className="link-button sl-warning__ok" onClick={sl.acknowledgeChanges}>{t.shortlist.changedOk}</button>
              )}
            </section>
          )}

          {empty ? (
            <section className="empty-shortlist" aria-labelledby="empty-title">
              <img className="brand-mark empty-shortlist__mark" src="/mark-navy.svg" alt="" width="48" height="48" />
              <h2 className="empty-shortlist__title" id="empty-title">{t.shortlist.emptyTitle}</h2>
              <p className="empty-shortlist__body">{t.shortlist.emptyBody}</p>
              <Link to="/" className="button button--primary empty-shortlist__find">{t.shortlist.findClasses}</Link>
            </section>
          ) : (
            <>
              {conflicts.length > 0 && (
                <section className="sl-warning" aria-labelledby="conflict-title">
                  <h2 className="sl-warning__title" id="conflict-title"><WarningIcon size={20} />{t.shortlist.conflictTitle(conflicts.length)}</h2>
                  {conflicts.map((c) => (
                    <div key={`${c.a.crn}-${c.b.crn}`} className="sl-warning__item">
                      <p>{t.shortlist.conflictPair(c.a.code, c.b.code, c.overlaps.map((o) => overlapPhrase(o, bounds)))}</p>
                      <Link to={coursePath(c.b.code)} className="sl-warning__link">{t.shortlist.seeOther(c.b.code)}</Link>
                    </div>
                  ))}
                </section>
              )}

              {active.length > 0 && <WeekGrid entries={active} highlight={highlight} onRemove={removeFromWeek} readOnly={shared} />}

              <section className="sl-sections" aria-labelledby="your-sections">
                <h2 className="sl-page__h2" id="your-sections">{t.shortlist.sectionsTitle}</h2>
                {undoBar}
                <ul className="sl-list">
                  {ordered.map((e) => (
                    <ShortlistRow
                      key={e.crn}
                      ref={(el) => (el ? rowRefs.current.set(e.crn, el) : rowRefs.current.delete(e.crn))}
                      entry={e}
                      conflictsWith={(byCrn.get(e.crn) ?? []).map((o) => o.code)}
                      linkedNote={linkedNote(e, entries)}
                      bounds={bounds}
                      onRemove={removeRow}
                      readOnly={shared}
                    />
                  ))}
                </ul>
              </section>

            </>
          )}
        </>
      )}
      </div>
      {split && (
        <div className="sl-page__aside">
          <RegisterChecklist entries={ordered.filter((e) => !e.cancelled)} conflicted={new Set(byCrn.keys())} termName={termName} rowProps={rowProps} />
          <div className="sl-share">
            <ShareButton
              url={`${window.location.origin}/schedule${buildShareHash(shared ? link.term : sl.termCode, shared ? link.crns : ownCrns)}`}
              termName={termName}
            />
            {!shared && <p className="sl-share__note">{t.shortlist.savedHere(termName)}</p>}
            <p className="sl-share__note">{t.shortlist.notRegistered}</p>
          </div>
        </div>
      )}
    </div>
  );
}
