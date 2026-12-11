import { forwardRef } from 'react';
import { Link } from 'react-router';
import { t } from '../../strings/index.js';
import { formatPlaceLine, formatSectionDates, formatSectionUnits, sectionTimeBlocks, seatStatus } from '../../lib/format.js';
import TimeColumn from '../TimeColumn.jsx';
import StatusLabel from '../StatusLabel.jsx';
import { HeartIcon, WarningIcon } from '../Icons.jsx';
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

// One saved section, time-first (design/refresh "Your sections"): every meeting pattern in the
// time column; course code and title (linked to its page), any overlap named in text, what
// changed, dates, units and place, and the seat status. Remove is the filled heart (a
// cancelled section gets a plain "Remove" and no copy button, so a dead CRN can't be pasted).
// readOnly (a shared list): the heart saves to your own list instead. Reused by the rail (task 8).
const ShortlistRow = forwardRef(function ShortlistRow(
  { entry, conflictsWith = [], linkedNote, bounds, onRemove, readOnly = false, showCopy = false },
  ref,
) {
  const { section, code, cancelled } = entry;
  const schedule = sectionTimeBlocks(section, { maxTimed: Infinity, maxOneDayDates: Infinity });
  const dates = formatSectionDates(section, bounds);
  const change = changeText(entry);
  const conflictId = `row-conflict-${entry.crn}`;
  // "4 units · Emeritus Hall 1624, Santa Rosa": a room says in person; other formats, and in person
  // with no room listed, are named.
  const place = formatPlaceLine(section);
  const format = schedule.format === t.format.inPerson && place ? null : schedule.format;
  const detail = cancelled ? null : [formatSectionUnits(section), format, place].filter(Boolean).join(t.format.sep);

  return (
    <li className={`sl-row${cancelled ? ' is-cancelled' : ''}${conflictsWith.length ? ' has-conflict' : ''}`} ref={ref} tabIndex={-1}>
      <TimeColumn schedule={schedule} />
      <div className="sl-row__body">
        <h3 className="sl-row__title">
          <Link to={`/course/${encodeURIComponent(code)}`}>
            <span className="sl-row__code">{code}</span>
            <span className="visually-hidden">{t.format.sep}</span>
            <span className="sl-row__name">{entry.title}</span>
          </Link>
        </h3>
        {schedule.plus.map((line) => (
          <p className="sl-row__detail" key={line}>{line}</p>
        ))}
        {schedule.oneDay && <p className="sl-row__dates">{schedule.oneDay}</p>}
        {linkedNote && <p className="sl-row__note">{linkedNote}</p>}
        {conflictsWith.length > 0 && (
          <p className="sl-row__conflict" id={conflictId}>
            <WarningIcon />
            {t.shortlist.rowConflict(conflictsWith)}
          </p>
        )}
        {change && <p className="sl-row__change">{change}</p>}
        {dates && <p className="sl-row__dates">{dates}</p>}
        {detail && <p className="sl-row__detail">{detail}</p>}
        {!cancelled && (
          <p className="sl-row__status">
            <StatusLabel seats={seatStatus(section)} section={section} />
          </p>
        )}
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
