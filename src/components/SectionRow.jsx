import { t } from '../strings/index.js';
import { formatSectionDates, formatSectionUnits, sectionDetailLine, sectionHeadline, sectionTags, seatStatus } from '../lib/format.js';
import { useId } from 'react';
import { Link } from 'react-router';
import { useConflictLine, useShortlist } from '../data/Shortlist.jsx';
import { saveGroup } from '../lib/shortlist.js';
import { usePreviewApi } from '../data/Desktop.jsx';
import CopyCrn from './CopyCrn.jsx';
import { keyboardFocus } from '../lib/focus.js';
import SaveHeart from './SaveHeart.jsx';
import { CheckIcon, WarningIcon } from './Icons.jsx';

// One section, in the fixed order from design-system.md "Section row": days and time, status
// badge, format/place/instructor, dates when not full term, tags, CRN.
// full (course detail): every meeting pattern and one-day date, the section's own topic title, its
// notes. rowRef/focusable: the row can take focus after "Show N more" reveals it.
// course: the section's course (the heart needs its sections to find a linked lecture or lab).
// Any overlap with a saved section is said in text at every width; the heart points at it.
export default function SectionRow({ section, course, code = course.id, bounds, maxTimed = 2, full = false, rowRef, focusable = false, shownCrns, labsPath, labsState }) {
  const conflictId = useId();
  const conflict = useConflictLine(section);
  const { isSaved } = useShortlist();
  // Desktop with a mouse: hovering the row (after a short delay) or focusing its heart (at once)
  // previews it on the rail's week; leaving the row or the heart takes it away. Off on touch screens and when the rail is closed.
  const preview = usePreviewApi();
  const hover = preview?.enabled
    ? { onMouseEnter: () => preview.hover(course, section), onMouseLeave: preview.unhover }
    : null;
  const group = saveGroup(course.sections, section);
  const { lines, moreTimes } = sectionHeadline(section, full ? { maxTimed: Infinity, maxOneDayDates: Infinity } : { maxTimed });
  const seats = seatStatus(section);
  const dates = formatSectionDates(section, bounds);
  const tags = sectionTags(section);

  return (
    <li className={`section-row${hover ? ' can-preview' : ''}`} ref={rowRef} tabIndex={focusable ? -1 : undefined} {...hover}>
      <div className="section-row__body">
        {full && section.title && <p className="section-row__topic">{t.course.sectionTopic(section.title)}</p>}
        <p className="section-row__when">
          {lines.map((line, i) => (
            <span key={i}>{line}</span>
          ))}
          {moreTimes > 0 && <span className="section-row__more">{t.format.moreTimes(moreTimes)}</span>}
        </p>
        <p className="section-row__status">
          <span className={`badge badge--${seats.tone}`}>
            {seats.label}
            {seats.detail && `${t.format.sep}${seats.detail}`}
          </span>
        </p>
        <p className="section-row__detail">{[formatSectionUnits(section), sectionDetailLine(section)].filter(Boolean).join(t.format.sep)}</p>
        {dates && <p className="section-row__dates">{dates}</p>}
        {conflict && (
          <p className="conflict-line" id={conflictId}>
            <WarningIcon />
            {conflict}
          </p>
        )}
        {group.kind === 'lecture-choose' && (
          <p className="section-row__lecture-note">
            {group.labs.some((l) => isSaved(l.crn)) ? (
              <><CheckIcon />{t.section.lectureSaved(group.labs.filter((l) => isSaved(l.crn)).map((l) => l.crn))}</>
            ) : shownCrns && labsPath && !group.labs.some((l) => shownCrns.has(l.crn)) ? (
              <>
                {t.section.lectureChooseHidden}{' '}
                <Link to={labsPath} state={labsState}>{t.section.lectureLabsLink(group.labs.length)}</Link>
              </>
            ) : (
              t.section.lectureChoose
            )}
          </p>
        )}
        {full && section.notes?.length > 0 && <p className="section-row__detail">{section.notes.join(t.format.sep)}</p>}
        {full && section.sectionNotes && <p className="section-row__notes">{section.sectionNotes}</p>}
        {tags.length > 0 && (
          <ul className="tag-list">
            {tags.map((tag) => (
              <li key={tag} className="tag">{tag}</li>
            ))}
          </ul>
        )}
        <div>
          <CopyCrn crn={section.crn} code={code} />
        </div>
      </div>
      <SaveHeart
        course={course}
        section={section}
        describedBy={conflict ? conflictId : undefined}
        // Keyboard focus only: a mouse click also focuses the heart, and that must not pin the preview.
        onFocus={preview?.enabled ? (e) => keyboardFocus(e) && preview.show(course, section) : undefined}
        onBlur={preview?.enabled ? preview.clear : undefined}
      />
    </li>
  );
}
