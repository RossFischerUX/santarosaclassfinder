import { forwardRef } from 'react';
import { Link, useLocation } from 'react-router';
import { t } from '../strings/index.js';
import { compareSections, formatTransfer, formatUnits, geTags, prereqSummary } from '../lib/format.js';
import SectionRow from './SectionRow.jsx';
import { ChevronRightIcon } from './Icons.jsx';

export const SECTIONS_ON_CARD = 3;

// linkSearch carries the applied filters ("?days=tue,thu"), so the detail page can offer "Only
// sections that fit your filters" (build task 5).
export function coursePath(course, linkSearch = '') {
  return `/course/${encodeURIComponent(course.id)}${linkSearch}`;
}

// A course and up to three of its matching sections, then "See all N sections" when the course has
// more sections than shown (spec v2 "Cards"). The code and title link to the course page on every
// card. sections: the sections that match the filters (default: all).
// matchLabel: "Matches “psychology”" when the student searched for more than one topic.
const CourseCard = forwardRef(function CourseCard({ course, sections: matching, bounds, matchLabel, linkSearch = '' }, headingRef) {
  const headingId = `course-${course.id.replace(/[^A-Za-z0-9]/g, '-')}`;
  const sections = [...(matching ?? course.sections)].sort(compareSections);
  const total = course.sections.length;
  const shown = sections.slice(0, SECTIONS_ON_CARD);
  // A lecture saved through its labs needs those labs in reach (filters or the 3-row limit can hide them).
  const shownCrns = new Set(shown.map((s) => s.crn));
  const meta = [formatUnits(course), formatTransfer(course)].filter(Boolean).join(t.format.sep);
  const prereq = prereqSummary(course);
  const ge = geTags(course);
  // The results address (search and filters) rides along, so the detail page's back link returns
  // to exactly this list.
  const location = useLocation();
  const linkState = { from: `${location.pathname}${location.search}` };

  return (
    <article className="course-card" aria-labelledby={headingId} data-course-id={course.id}>
      <div className="course-card__head">
        <h3 className="course-card__title" id={headingId} ref={headingRef} tabIndex={-1}>
          <Link className="course-card__link" to={coursePath(course, linkSearch)} state={linkState}>
            <span className="course-card__codeline">
              <span className="course-card__code">{course.id}</span>
              {course.oldCode && (
                <span className="course-card__was">
                  {t.format.sep}
                  {t.results.was(course.oldCode)}
                </span>
              )}
            </span>
            {' '}
            <span className="course-card__name">{course.title}</span>
          </Link>
        </h3>
        {matchLabel && <p className="course-card__match">{matchLabel}</p>}
        {meta && <p className="course-card__meta">{meta}</p>}
        {prereq && <p className="course-card__prereq">{prereq}</p>}
        {ge.length > 0 && (
          <p className="course-card__counts">
            {t.results.countsFor}{' '}
            {ge.map((tag, i) => (
              <span key={tag}>
                {i > 0 && t.results.countsForJoin}
                <strong>{tag}</strong>
              </span>
            ))}
          </p>
        )}
      </div>
      <ul className="course-card__sections">
        {shown.map((s) => (
          <SectionRow key={s.crn} section={s} course={course} bounds={bounds} shownCrns={shownCrns} labsPath={coursePath(course)} labsState={linkState} />
        ))}
      </ul>
      {total > shown.length && (
        <Link className="course-card__all" to={coursePath(course, linkSearch)} state={linkState} aria-label={t.results.seeAllLabel(total, course.id)}>
          {t.results.seeAll(total)}
          <ChevronRightIcon size={17} />
        </Link>
      )}
    </article>
  );
});

export default CourseCard;
