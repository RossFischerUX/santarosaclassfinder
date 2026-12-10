import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router';
import { t } from '../../strings/index.js';
import { formatSectionUnits, sectionHeadline } from '../../lib/format.js';
import { HeartIcon, WarningIcon } from '../Icons.jsx';
import SaveHeart from '../SaveHeart.jsx';

const FOCUSABLE = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

// The classes behind a merged block on the phone week (WeekGrid): a small bottom sheet listing each
// one (code, title, days and times, units) with its heart to remove it. Same dialog pattern as the
// filter sheet: portalled to <body>, the page behind made inert, focus on the title, Tab kept inside,
// Escape, the close button or the backdrop close it, and focus goes back to the block (returnFocus()).
// entries: the shortlist entries in the group (they drop out as they're removed; none left closes it).
export default function WeekGroupSheet({ title, entries, onClose, onRemove, readOnly = false, returnFocus }) {
  const dialogRef = useRef(null);
  const titleRef = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const returnRef = useRef(returnFocus);
  returnRef.current = returnFocus;

  useEffect(() => {
    const page = document.querySelector('.page');
    if (page) page.inert = true;
    document.documentElement.classList.add('has-sheet');
    titleRef.current?.focus();
    return () => {
      if (page) page.inert = false;
      document.documentElement.classList.remove('has-sheet');
      returnRef.current?.();
    };
  }, []);

  useEffect(() => {
    if (!entries.length) closeRef.current();
  }, [entries.length]);

  const onKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'Tab') {
      const items = [...dialogRef.current.querySelectorAll(FOCUSABLE)].filter((el) => !el.disabled);
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === titleRef.current)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  };

  return createPortal(
    <div className="sheet-layer">
      <div className="sheet-backdrop" aria-hidden="true" onClick={onClose} />
      <div ref={dialogRef} className="mini-sheet" role="dialog" aria-modal="true" aria-labelledby="week-group-title" onKeyDown={onKeyDown}>
        <div className="mini-sheet__header">
          <h2 id="week-group-title" className="mini-sheet__title" ref={titleRef} tabIndex={-1}>
            <WarningIcon />
            {title}
          </h2>
          <button type="button" className="filter-sheet__close" aria-label={t.shortlist.weekGroupClose} onClick={onClose}>
            <svg aria-hidden="true" focusable="false" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
        <ul className="mini-sheet__list">
          {entries.map((e) => {
            const units = formatSectionUnits(e.section);
            return (
              <li key={e.crn} className="mini-sheet__item">
                <div className="mini-sheet__body">
                  <h3 className="mini-sheet__code">
                    <Link to={`/course/${encodeURIComponent(e.code)}`}>
                      {e.code}
                      {e.title && `${t.format.sep}${e.title}`}
                    </Link>
                  </h3>
                  <p className="mini-sheet__when">
                    {sectionHeadline(e.section, { maxTimed: Infinity, maxOneDayDates: 2 }).lines.map((line, i) => (
                      <span key={i}>{line}</span>
                    ))}
                  </p>
                  {units && <p className="mini-sheet__units">{units}</p>}
                </div>
                {readOnly ? (
                  e.course && <SaveHeart course={e.course} section={e.section} />
                ) : (
                  <button type="button" className="heart-button is-saved" onClick={() => onRemove(e.crn)} aria-label={t.shortlist.remove(e.code, e.crn)}>
                    <HeartIcon size={24} filled />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </div>,
    document.body,
  );
}
