import { forwardRef } from 'react';
import { Link } from 'react-router';
import { t } from '../strings/index.js';
import { compareSections, formatTransfer, formatUnits, geTags, prereqSummary } from '../lib/format.js';
import SectionRow from './SectionRow.jsx';

export const SECTIONS_ON_CARD = 3;

export function coursePath(course) {
  return `/course/${encodeURIComponent(course.id)}`;
}

// A course and up to three of its sections, then "See all N sections" (spec v2 "Cards").
// matchLabel: "Matches “psychology”" when the student searched for more than one topic.
const CourseCard = forwardRef(function CourseCard({ course, bounds, matchLabel }, headingRef) {
  const headingId = `course-${course.id.replace(/[^A-Za-z0-9]/g, '-')}`;
  const sections = [...course.sections].sort(compareSections);
  const shown = sections.slice(0, SECTIONS_ON_CARD);
  const meta = [formatUnits(course), formatTransfer(course)].filter(Boolean).join(t.format.sep);
  const prereq = prereqSummary(course);
  const ge = geTags(course);

  return (
    <article className="course-card" aria-labelledby={headingId}>
      <div className="course-card__head">
        <h3 className="course-card__title" id={headingId} ref={headingRef} tabIndex={-1}>
          <span className="course-card__code">{course.id}</span>
          {course.oldCode && (
            <span className="course-card__was">
              {t.format.sep}
              {t.results.was(course.oldCode)}
            </span>
          )}
          {' '}
          <span className="course-card__name">{course.title}</span>
        </h3>
        {matchLabel && <p className="course-card__match">{matchLabel}</p>}
        {meta && <p className="course-card__meta">{meta}</p>}
        {prereq && <p className="course-card__prereq">{prereq}</p>}
        {ge.length > 0 && (
          <ul className="tag-list">
            {ge.map((tag) => (
              <li key={tag} className="tag">{tag}</li>
            ))}
          </ul>
        )}
      </div>
      <ul className="course-card__sections">
        {shown.map((s) => (
          <SectionRow key={s.crn} section={s} code={course.id} bounds={bounds} />
        ))}
      </ul>
      {sections.length > shown.length && (
        <Link className="course-card__all" to={coursePath(course)} aria-label={t.results.seeAllLabel(sections.length, course.id)}>
          {t.results.seeAll(sections.length)}
        </Link>
      )}
    </article>
  );
});

export default CourseCard;
