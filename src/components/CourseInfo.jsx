import { t } from '../strings/index.js';
import { formatTransfer, formatUnits } from '../lib/format.js';
import { countsFor, prerequisiteText } from '../lib/course.js';
import ExternalLink from './ExternalLink.jsx';

// The course column of the detail page: code and title (the page's H1), old number, units and
// transfer, everything it counts for, then "About this course". On desktop (task 8) this column
// sits beside the sections column.
export default function CourseInfo({ course }) {
  const meta = [formatUnits(course), formatTransfer(course)].filter(Boolean).join(t.format.sep);
  const counts = countsFor(course);
  const others = counts.others.map((p) => t.course.patterns[p.key](t.course.areaList(p.areas)));
  const prereq = prerequisiteText(course);

  return (
    <div className="course-info">
      <section className="course-band course-head" aria-labelledby="course-title">
        <h1 className="course-head__title" id="course-title">
          <span className="course-head__code">{course.id}</span>{' '}
          <span className="course-head__name">{course.title}</span>
        </h1>
        {course.oldCode && <p className="course-head__was">{t.course.was(course.oldCode)}</p>}
        {meta && <p className="course-head__meta">{meta}</p>}
        {counts.calGetc.length > 0 && (
          <ul className="tag-list" aria-label={t.course.countsFor}>
            {counts.calGetc.map((tag) => (
              <li key={tag} className="tag">{tag}</li>
            ))}
          </ul>
        )}
        {(others.length > 0 || counts.cid.length > 0) && (
          <p className="course-head__also">
            {others.length > 0 && t.course.alsoCounts(others)}
            {others.length > 0 && counts.cid.length > 0 && ' '}
            {counts.cid.length > 0 && t.course.cid(counts.cid)}
          </p>
        )}
      </section>

      <section className="course-band course-about" aria-labelledby="course-about">
        <h2 className="course-band__title" id="course-about">{t.course.about}</h2>
        {course.description ? (
          <p className="course-about__description">{course.description}</p>
        ) : (
          <div className="course-about__missing">
            <p>{t.course.noDescription}</p>
            <ExternalLink href={t.links.scheduleOfClasses} className="course-about__missing-link">
              {t.course.noDescriptionLink}
            </ExternalLink>
          </div>
        )}
        {course.srjcNotes && <p className="course-about__notes">{course.srjcNotes}</p>}
        <dl className="course-about__facts">
          <dt>{t.course.prerequisites}</dt>
          <dd>{prereq ?? t.course.none}</dd>
          {course.recommendedPrep && (
            <>
              <dt>{t.course.recommended}</dt>
              <dd>{course.recommendedPrep}</dd>
            </>
          )}
        </dl>
      </section>
    </div>
  );
}
