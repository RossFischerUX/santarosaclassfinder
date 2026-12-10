import { forwardRef } from 'react';
import { Link } from 'react-router';
import { t } from '../../strings/index.js';
import { formatPlaceParts, formatSectionDates, formatSectionUnits, sectionHeadline, seatText } from '../../lib/format.js';
import { HeartIcon } from '../Icons.jsx';
import CopyCrn from '../CopyCrn.jsx';
import SaveHeart from '../SaveHeart.jsx';

// What changed since saving, as the row says it.
export function changeText(entry) {
  const c = entry.change;
  if (!c) return null;
  if (c.kind === 'cancelled') return t.shortlist.cancelled;
  if (c.kind === 'times') return t.shortlist.timesChanged;
  if (c.kind === 'full') return t.shortlist.nowFull(c.waitCount, (entry.section.seats?.waitCapacity ?? 0) > 0);
  return t.shortlist.nowWaitlist(c.waitCount);
}

// One saved section: course code and title (linked to its page), every meeting pattern, any
// overlap named in text, what changed, dates, place and seats. Remove is the filled heart (a
// cancelled section gets a plain "Remove" and no copy button, so a dead CRN can't be pasted).
// readOnly (a shared list): the heart saves to your own list instead. Reused by the rail (task 8).
const ShortlistRow = forwardRef(function ShortlistRow(
  { entry, conflictsWith = [], linkedNote, bounds, onRemove, readOnly = false, showCopy = false },
  ref,
) {
  const { section, code, cancelled } = entry;
  const { lines } = sectionHeadline(section, { maxTimed: Infinity, maxOneDayDates: Infinity });
  const dates = formatSectionDates(section, bounds);
  const change = changeText(entry);
  const conflictId = `row-conflict-${entry.crn}`;
  const detail = cancelled ? null : [formatSectionUnits(section), ...formatPlaceParts(section), seatText(section)].filter(Boolean).join(t.format.sep);

  return (
    <li className={`sl-row${cancelled ? ' is-cancelled' : ''}`} ref={ref} tabIndex={-1}>
      <div className="sl-row__body">
        <h3 className="sl-row__title">
          <Link to={`/course/${encodeURIComponent(code)}`}>
            {code}
            {t.format.sep}
            {entry.title}
          </Link>
        </h3>
        <p className="sl-row__when">
          {lines.map((line, i) => (
            <span key={i}>{line}</span>
          ))}
        </p>
        {linkedNote && <p className="sl-row__note">{linkedNote}</p>}
        {conflictsWith.length > 0 && (
          <p className="sl-row__conflict" id={conflictId}>
            <span aria-hidden="true">⚠ </span>
            {t.shortlist.rowConflict(conflictsWith)}
          </p>
        )}
        {change && <p className="sl-row__change">{change}</p>}
        {dates && <p className="sl-row__dates">{dates}</p>}
        {detail && <p className="sl-row__detail">{detail}</p>}
        {showCopy && !cancelled && (
          <div>
            <CopyCrn crn={entry.crn} code={code} />
          </div>
        )}
      </div>
      {readOnly ? (
        entry.course && <SaveHeart course={entry.course} section={section} />
      ) : cancelled ? (
        <button type="button" className="button button--secondary sl-row__remove-text" onClick={() => onRemove(entry.crn)} aria-label={t.shortlist.remove(code, entry.crn)}>
          {t.shortlist.removeText}
        </button>
      ) : (
        <button
          type="button"
          className="heart-button is-saved"
          onClick={() => onRemove(entry.crn)}
          aria-label={t.shortlist.remove(code, entry.crn)}
          aria-describedby={conflictsWith.length ? conflictId : undefined}
        >
          <HeartIcon size={24} filled />
        </button>
      )}
    </li>
  );
});

export default ShortlistRow;
