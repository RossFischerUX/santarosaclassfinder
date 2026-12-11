import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { t } from '../strings/index.js';
import { DEFAULT_FILTERS, applyFilters, filterCounts } from '../lib/filters.js';
import { useAnnounce } from './Announcer.jsx';
import FilterGroups from './FilterGroups.jsx';
import { CloseIcon } from './Icons.jsx';

const ANIMATION_MS = 200;
const COUNT_ANNOUNCE_DELAY = 500; // after the last filter change (design/README.md)
const FOCUSABLE = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// The filter sheet under 900 px (filters.png): a modal dialog, full screen on phones and a side
// drawer on tablets (600–899 px). Choices are a draft until "Show N courses"; the close button and Escape close
// without applying. The parent mounts it only while open; focus returns to returnFocusRef (the
// Filters button) when it unmounts.
//
// It is portalled to <body> and the page behind it is made inert, rather than using <dialog>
// showModal(), because showModal would also make the site's one live region (outside the page)
// inert, and the count announcements must still be heard.
export default function FilterSheet({ initial, hits, options, onApply, onClose, returnFocusRef }) {
  const [draft, setDraft] = useState(initial);
  const [closing, setClosing] = useState(false);
  const dialogRef = useRef(null);
  const titleRef = useRef(null);
  const announce = useAnnounce();

  const counts = useMemo(() => filterCounts(hits, draft), [hits, draft]);
  // The button counts what the results page will list at the top ("6 courses · 8 sections"), not the
  // sections with no set times that go in the box under it. When only the box has sections, it says so.
  const { shown, label, status } = useMemo(() => {
    const r = applyFilters(hits, draft);
    const listed = { courses: r.main.length, sections: r.main.reduce((n, h) => n + h.sections.length, 0) };
    const text = listed.courses
      ? t.filters.show(listed.courses, listed.sections)
      : r.box.sections ? t.filters.noSetTimes.show(r.box.sections) : t.filters.showNone;
    // What a screen reader hears: a count, never the button's "Show …".
    const said = listed.courses ? t.results.counts(listed) : r.box.sections ? t.filters.noSetTimes.heading(r.box.sections) : t.filters.showNone;
    return { shown: listed, label: text, status: said };
  }, [hits, draft]);

  // Make the page behind inert, lock its scroll, and put focus on the sheet's title.
  useEffect(() => {
    const page = document.querySelector('.page');
    if (page) page.inert = true;
    document.documentElement.classList.add('has-sheet');
    titleRef.current?.focus();
    return () => {
      if (page) page.inert = false;
      document.documentElement.classList.remove('has-sheet');
      // Back to the Filters button, now that the page is no longer inert.
      returnFocusRef?.current?.focus();
    };
  }, [returnFocusRef]);

  // Read the new count (only the count) once choices settle; not when the sheet opens.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    announce(status, { delay: COUNT_ANNOUNCE_DELAY });
  }, [status, announce]);

  const finish = (apply) => {
    if (closing) return;
    if (apply) onApply(draft);
    setClosing(true);
    setTimeout(onClose, reducedMotion() ? 0 : ANIMATION_MS);
  };

  const onKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      finish(false);
    } else if (e.key === 'Tab') {
      // Keep Tab inside the dialog (the page is inert, but Tab could still reach the browser UI).
      const items = [...dialogRef.current.querySelectorAll(FOCUSABLE)].filter((el) => !el.disabled && el.offsetParent !== null);
      if (!items.length) return;
      const firstItem = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && (document.activeElement === firstItem || document.activeElement === titleRef.current)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        firstItem.focus();
      }
    }
  };

  return createPortal(
    <div className={`sheet-layer${closing ? ' is-closing' : ''}`}>
      <div className="sheet-backdrop" aria-hidden="true" onClick={() => finish(false)} />
      <div
        ref={dialogRef}
        className="filter-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="filter-sheet-title"
        onKeyDown={onKeyDown}
      >
        <div className="filter-sheet__header">
          <h2 id="filter-sheet-title" className="filter-sheet__title" ref={titleRef} tabIndex={-1}>{t.filters.title}</h2>
          <div className="filter-sheet__actions">
            <button type="button" className="filter-sheet__clear" onClick={() => setDraft(DEFAULT_FILTERS)}>
              {t.filters.clearAll}
            </button>
            <button type="button" className="filter-sheet__close" aria-label={t.filters.close} onClick={() => finish(false)}>
              <CloseIcon size={22} />
            </button>
          </div>
        </div>
        <div className="filter-sheet__body">
          <FilterGroups filters={draft} counts={counts} options={options} onChange={setDraft} total={shown.sections} />
        </div>
        <div className="filter-sheet__footer">
          <button type="button" className="show-button" onClick={() => finish(true)}>
            <span className="show-button__main">{label}</span>
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
