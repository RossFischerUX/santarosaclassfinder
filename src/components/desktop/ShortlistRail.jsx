import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { t } from '../../strings/index.js';
import { useTermData } from '../../data/TermData.jsx';
import { useShortlist } from '../../data/Shortlist.jsx';
import { HEADING_IDS, PANEL_IDS, useDesktop, usePreview } from '../../data/Desktop.jsx';
import { useNow } from '../../lib/useNow.js';
import { isStale } from '../../lib/freshness.js';
import { compareSections, formatDays, formatSectionUnits, sectionHeadline, termBounds } from '../../lib/format.js';
import { overlapPhrase, saveGroup, unitsTotal, weekBlocks, wouldOverlap } from '../../lib/shortlist.js';
import { ChevronDownIcon, HeartIcon, WarningIcon } from '../Icons.jsx';
import StaleBanner from '../StaleBanner.jsx';
import SaveConfirmation from '../SaveConfirmation.jsx';
import { useWeekHighlight } from '../shortlist/useWeekHighlight.js';
import WeekGrid from '../shortlist/WeekGrid.jsx';
import EdgeTab from './EdgeTab.jsx';
import RailRow from './RailRow.jsx';
import { useFitWindow } from '../../lib/useFitWindow.js';

// What a hovered or focused section would add to the week: the section (with its linked lecture or
// lab), unless it's already saved. -> { entries, line } or null.
function usePreviewEntries(preview, isSaved, active) {
  return useMemo(() => {
    if (!preview) return null;
    const { course, section } = preview;
    const group = saveGroup(course.sections, section);
    const crns = group.crns.length ? group.crns : [section.crn];
    if (crns.every((crn) => isSaved(crn))) return null;
    const entries = crns
      .map((crn) => course.sections.find((s) => s.crn === crn))
      .filter(Boolean)
      .map((s) => ({ crn: s.crn, code: course.id, title: course.title, section: s }));
    const timed = weekBlocks(entries).length > 0;
    const when = entries
      .map((e) => sectionHeadline(e.section, { maxTimed: 2, maxOneDayDates: 1 }).lines.join(', '))
      .join('; ');
    const overlap = entries.map((e) => wouldOverlap(e.section, active)).filter(Boolean);
    const codes = [...new Set(overlap.flatMap((w) => w.others.map((o) => o.code)))];
    const u = unitsTotal(entries.map((e) => e.section));
    const units = u.max > 0 ? t.shortlist.units(u) : formatSectionUnits(section);
    return { entries, strong: t.rail.previewStrong(course.id, [units, when].filter(Boolean).join(', ')), rest: codes.length ? t.rail.previewOverlap(codes) : timed ? '' : t.rail.previewNoTimes };
  }, [preview, isSaved, active]);
}

// The shortlist rail (900 px and up, results and course pages; desktop-results.png and
// desktop-railstates.png). Live: it follows the shortlist as sections are saved, flags conflicts,
// and previews a hovered or keyboard-focused section on its week. Capped at the window height; with
// many saved, the list scrolls while the week and "Open shortlist" stay in view.
// "Save a section with [heart] to see it on your week." The icon is read as its word.
function EmptyBody() {
  const b = t.rail.emptyBody;
  return (
    <>
      {b.before} <HeartIcon size={16} /><span className="visually-hidden">{b.heartWord}</span> {b.after}
    </>
  );
}

export default function ShortlistRail() {
  const sl = useShortlist();
  const { termInfo, term } = useTermData();
  const { open, setOpen } = useDesktop();
  const preview = usePreview();
  const now = useNow();
  const isOpen = open.rail;
  const termName = termInfo?.description ?? '';
  const bounds = useMemo(() => (sl.liveData ? termBounds(sl.liveData.courses) : null), [sl.liveData]);
  const pv = usePreviewEntries(isOpen ? preview : null, sl.isSaved, sl.active);
  // Hovering a row, or focus inside it, rings that section's blocks on the week (as the shortlist page's checklist does).
  const { highlight, rowProps } = useWeekHighlight();

  // Conflicting sections first, then by time.
  const ordered = useMemo(
    () =>
      [...sl.entries].sort(
        (a, b) => (sl.conflictsByCrn.has(b.crn) ? 1 : 0) - (sl.conflictsByCrn.has(a.crn) ? 1 : 0) || compareSections(a.section, b.section),
      ),
    [sl.entries, sl.conflictsByCrn],
  );
  const units = unitsTotal(sl.active.map((e) => e.section));
  const changed = sl.entries.filter((e) => e.change);

  // ---- The tab pulses once when a section is saved while the rail is collapsed ----
  const [pulse, setPulse] = useState(false);
  const lastCount = useRef(sl.count);
  useEffect(() => {
    if (sl.count > lastCount.current && !isOpen) setPulse(true);
    lastCount.current = sl.count;
  }, [sl.count, isOpen]);

  // ---- Remove with Undo; focus goes to the next row ----
  const rowRefs = useRef(new Map());
  const [undo, setUndo] = useState(null);
  const focusAfter = useRef(null);
  useEffect(() => {
    const target = focusAfter.current;
    if (!target) return;
    focusAfter.current = null;
    (rowRefs.current.get(target) ?? document.getElementById(HEADING_IDS.rail))?.focus();
  });
  const removeRow = (crn) => {
    const at = ordered.findIndex((e) => e.crn === crn);
    const result = sl.remove(crn);
    const gone = new Set(result.removed.map((r) => r.item.crn));
    const next = ordered.slice(at + 1).find((e) => !gone.has(e.crn)) ?? [...ordered.slice(0, at)].reverse().find((e) => !gone.has(e.crn));
    focusAfter.current = next ? next.crn : 'heading';
    setUndo(result);
  };
  const undoRemove = () => {
    sl.restore(undo.removed);
    focusAfter.current = undo.removed[0]?.item.crn ?? 'heading';
    setUndo(null);
  };
  // A new save replaces the Undo offer (it would put back an older state). With the rail open, the
  // rail updating is the save's feedback: no confirmation box.
  const { confirmation, dismissConfirmation } = sl;
  useEffect(() => {
    if (!confirmation) return;
    setUndo(null);
    if (isOpen) dismissConfirmation();
  }, [confirmation, isOpen, dismissConfirmation]);

  const railRef = useRef(null);
  useFitWindow(railRef);

  // ---- "N more below" and a down chevron while the list scrolls inside the rail ----
  const listRef = useRef(null);
  const [below, setBelow] = useState(0);
  useLayoutEffect(() => {
    const el = listRef.current;
    if (!el) return undefined;
    const measure = () => {
      const bottom = el.scrollTop + el.clientHeight;
      setBelow([...el.querySelectorAll(':scope > li')].filter((li) => li.offsetTop >= bottom - 2).length);
    };
    measure();
    el.addEventListener('scroll', measure, { passive: true });
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    ro?.observe(el);
    return () => {
      el.removeEventListener('scroll', measure);
      ro?.disconnect();
    };
  }, [ordered.length, isOpen]);

  const conflictCount = sl.conflicts.length;
  const empty = sl.items.length === 0;

  return (
    <div className={`side side--rail${isOpen ? '' : ' is-collapsed'}`}>
      <EdgeTab
        which="rail"
        open={isOpen}
        onToggle={() => setOpen('rail', !isOpen)}
        tip={isOpen ? t.panels.hideShortlist : t.panels.showShortlist}
        label={isOpen ? t.panels.hideShortlist : t.panels.showShortlistLabel(sl.count, conflictCount)}
        pulse={pulse}
        onPulseEnd={() => setPulse(false)}
      >
        <HeartIcon size={22} filled={sl.count > 0} />
        {sl.count > 0 && <span className="edge-tab__count edge-tab__count--filled">{sl.count}</span>}
        {conflictCount > 0 && <span className="edge-tab__warn"><WarningIcon size={12} /></span>}
      </EdgeTab>
      {/* Beside the tab, only while the rail is collapsed; when it's open, the rail updating is the feedback. */}
      {!isOpen && <SaveConfirmation onShow={() => setOpen('rail', true)} />}
      <div className="side__clip">
        <aside ref={railRef} id={PANEL_IDS.rail} className="side__panel rail" aria-labelledby={HEADING_IDS.rail}>
          <div className="side__head">
            <h2 className="side__title" id={HEADING_IDS.rail} tabIndex={-1}>
              <Link to="/schedule" className="rail__title-link">{t.rail.title}</Link>
            </h2>
            <p className="side__help">{t.rail.summary(termName, sl.count, units.max > 0 ? t.shortlist.units(units) : null)}</p>
          </div>

          {empty ? (
            <div className="rail__empty">
              {undo && <UndoBar undo={undo} onUndo={undoRemove} />}
              <img className="brand-mark" src="/mark-navy.svg" alt="" width="32" height="32" />
              <h3 className="rail__empty-title">{t.rail.emptyTitle}</h3>
              <p className="rail__empty-body"><EmptyBody /></p>
            </div>
          ) : (
            <div className="rail__body">
              {term && isStale(term.fetchedAt, now) && <StaleBanner fetchedAt={term.fetchedAt} now={now} />}
              {sl.otherTerms.length > 0 && (
                <div className="sl-notice">
                  {sl.otherTerms.map((o) => (
                    <p key={o.code}>{t.shortlist.differentTerm(termName, o.count, o.name)}</p>
                  ))}
                </div>
              )}
              {changed.length > 0 && (
                <div className="rail__notice">
                  <WarningIcon />
                  <span>
                    <strong>{t.rail.changed(changed.length)}</strong>{' '}
                    {changed.map((e) => `${e.code} · ${t.section.crn(e.crn)}`).join(t.format.sep)}.{' '}
                    <Link to="/schedule">{t.rail.open}</Link>
                  </span>
                </div>
              )}
              {sl.conflicts.map((c) => (
                // One line: "AJ 22 and NRM 72 overlap Wed". The rows and the schedule page give the
                // times and dates; screen readers hear them here too.
                <p key={`${c.a.crn}-${c.b.crn}`} className="rail__notice rail__notice--line">
                  <WarningIcon />
                  <span>
                    <span className="visually-hidden">{t.rail.conflictStrong} </span>
                    <strong>{t.rail.conflictPair(c.a.code, c.b.code)}</strong>{' '}
                    {t.rail.conflictDays(formatDays(c.overlaps.flatMap((o) => o.days)))}
                    <span className="visually-hidden">: {c.overlaps.map((o) => overlapPhrase(o, bounds)).join('; ')}.</span>
                  </span>
                </p>
              ))}
              <WeekGrid entries={sl.active} compact preview={pv?.entries ?? []} highlight={highlight} headingId="rail-week-heading" />
              {undo && <UndoBar undo={undo} onUndo={undoRemove} />}
              <div className={`rail__list-wrap${ordered.length > 3 ? ' is-long' : ''}`}>
                {/* Floats over the top of the list, so the panel's bottom doesn't jump (Ross's review). */}
                {pv && (
                  <p className="rail__preview" aria-hidden="true">
                    <strong>{pv.strong}</strong> {pv.rest}
                  </p>
                )}
                <ul className="rail__list" ref={listRef} aria-label={t.shortlist.sectionsTitle}>
                  {ordered.map((e) => (
                    <RailRow
                      key={e.crn}
                      ref={(el) => (el ? rowRefs.current.set(e.crn, el) : rowRefs.current.delete(e.crn))}
                      entry={e}
                      conflictsWith={(sl.conflictsByCrn.get(e.crn) ?? []).map((o) => o.code)}
                      onRemove={removeRow}
                      {...rowProps(e.crn)}
                    />
                  ))}
                </ul>
                {below > 0 && <span className="rail__fade" aria-hidden="true" />}
              </div>
              {below > 0 && <p className="rail__more" aria-hidden="true">{t.rail.moreBelow(below)} <ChevronDownIcon size={12} /></p>}
              {/* Pinned to the panel's bottom, so it shows even when the panel has to scroll. */}
              <div className="rail__foot">
                <Link to="/schedule" className="button button--primary rail__open">{t.rail.open}</Link>
                <p className="rail__note">{t.rail.savedNote}</p>
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

function UndoBar({ undo, onUndo }) {
  return (
    <p className="undo-bar rail__undo">
      <span>{t.shortlist.removed(undo.codes)}</span>
      <span aria-hidden="true">{t.format.sep}</span>
      <button type="button" className="link-button undo-bar__button" onClick={onUndo} aria-label={t.shortlist.undoLabel(undo.codes)}>
        {t.shortlist.undo}
      </button>
    </p>
  );
}
