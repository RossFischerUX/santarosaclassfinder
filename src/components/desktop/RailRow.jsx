import { forwardRef } from 'react';
import { Link } from 'react-router';
import { t } from '../../strings/index.js';
import { formatSectionUnits, sectionHeadline } from '../../lib/format.js';
import { changeText } from '../shortlist/ShortlistRow.jsx';
import { HeartIcon } from '../Icons.jsx';
import CopyCrn from '../CopyCrn.jsx';

// One saved section in the desktop rail (desktop-results.png, desktop-railstates.png): the course
// code links to its page; every meeting pattern with start and end times; any overlap named in
// text; what changed since saving. The CRN copies; the filled heart removes (with Undo). A
// cancelled section has no copy button, only "Remove", so a dead CRN can't be pasted.
const RailRow = forwardRef(function RailRow({ entry, conflictsWith = [], onRemove, ...rowEvents }, ref) {
  const { section, code, cancelled } = entry;
  const { lines } = sectionHeadline(section, { maxTimed: Infinity, maxOneDayDates: 2 });
  const change = changeText(entry);
  const conflictId = `rail-conflict-${entry.crn}`;

  return (
    <li className={`rail-row${cancelled ? ' is-cancelled' : ''}`} ref={ref} tabIndex={-1} {...rowEvents}>
      <div className="rail-row__body">
        <h3 className="rail-row__code">
          <Link to={`/course/${encodeURIComponent(code)}`}>{code}</Link>
        </h3>
        {entry.title && <p className="rail-row__title">{entry.title}</p>}
        <p className="rail-row__when">
          {lines.map((line, i) => (
            <span key={i}>{line}</span>
          ))}
        </p>
        {!cancelled && formatSectionUnits(section) && <p className="rail-row__units">{formatSectionUnits(section)}</p>}
        {conflictsWith.length > 0 && (
          <p className="rail-row__conflict" id={conflictId}>
            <span aria-hidden="true">⚠ </span>
            {t.rail.overlaps(conflictsWith)}
          </p>
        )}
        {change && <p className="rail-row__change">{change}</p>}
      </div>
      {!cancelled && <CopyCrn crn={entry.crn} code={code} />}
      {cancelled ? (
        <button type="button" className="button button--secondary rail-row__remove-text" onClick={() => onRemove(entry.crn)} aria-label={t.shortlist.remove(code, entry.crn)}>
          {t.shortlist.removeText}
        </button>
      ) : (
        <button
          type="button"
          className="heart-button is-saved rail-row__remove"
          onClick={() => onRemove(entry.crn)}
          aria-label={t.shortlist.remove(code, entry.crn)}
          aria-describedby={conflictsWith.length ? conflictId : undefined}
        >
          <HeartIcon size={20} filled />
        </button>
      )}
    </li>
  );
});

export default RailRow;
