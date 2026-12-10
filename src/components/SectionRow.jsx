import { t } from '../strings/index.js';
import { formatSectionDates, sectionDetailLine, sectionHeadline, sectionTags, seatStatus } from '../lib/format.js';
import CopyCrn from './CopyCrn.jsx';
import { HeartIcon } from './Icons.jsx';

// One section, in the fixed order from design-system.md "Section row": days and time, status
// badge, format/place/instructor, dates when not full term, tags, CRN.
// full (course detail): every meeting pattern and one-day date, the section's own topic title, its
// notes. rowRef/focusable: the row can take focus after "Show N more" reveals it.
export default function SectionRow({ section, code, bounds, maxTimed = 2, full = false, rowRef, focusable = false }) {
  const { lines, moreTimes } = sectionHeadline(section, full ? { maxTimed: Infinity, maxOneDayDates: Infinity } : { maxTimed });
  const seats = seatStatus(section);
  const dates = formatSectionDates(section, bounds);
  const tags = sectionTags(section);

  return (
    <li className="section-row" ref={rowRef} tabIndex={focusable ? -1 : undefined}>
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
        <p className="section-row__detail">{sectionDetailLine(section)}</p>
        {dates && <p className="section-row__dates">{dates}</p>}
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
      {/* Saving comes with the shortlist (build task 6). Until then the heart is shown, unpressed. */}
      <button type="button" className="heart-button" aria-pressed="false" aria-label={t.section.save(code, section.crn)}>
        <HeartIcon size={24} />
      </button>
    </li>
  );
}
