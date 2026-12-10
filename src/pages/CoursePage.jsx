import { useMemo } from 'react';
import { useLocation, useParams } from 'react-router';
import { t } from '../strings/index.js';
import { useTermData } from '../data/TermData.jsx';
import { useDocumentTitle } from '../lib/useDocumentTitle.js';
import { useNow } from '../lib/useNow.js';
import { ageParts, isStale } from '../lib/freshness.js';
import { termBounds } from '../lib/format.js';
import { filtersFromParams, filtersKey, sanitizeFilters, termOptions } from '../lib/filters.js';
import CourseInfo from '../components/CourseInfo.jsx';
import CourseSections from '../components/CourseSections.jsx';
import BackToResults from '../components/BackToResults.jsx';
import StaleBanner from '../components/StaleBanner.jsx';
import { ErrorState, LoadingState } from '../components/LoadStates.jsx';

// Course detail (build task 5): /course/ENGL%20C1000?days=tue,thu. The filter part of the results
// address rides along so "Only sections that fit your filters" can start checked.
export default function CoursePage() {
  const { id } = useParams();
  const location = useLocation();
  const { status, term, termInfo, error, retry } = useTermData();
  const now = useNow();
  const course = useMemo(() => term?.courses.find((c) => c.id === id) ?? null, [term, id]);
  const bounds = useMemo(() => (term ? termBounds(term.courses) : null), [term]);
  const options = useMemo(() => (term ? termOptions(term.courses) : null), [term]);
  const filters = useMemo(() => {
    const F = filtersFromParams(new URLSearchParams(location.search)).filters;
    return options ? sanitizeFilters(F, options) : F;
  }, [location.search, options]);
  const termName = term?.termDescription ?? termInfo?.description;

  const notFound = status === 'ready' && !course;
  useDocumentTitle(course ? t.course.title(course.id, course.title) : notFound ? t.course.notFoundTitle : id);

  if (status !== 'ready') {
    return (
      <div className="course-page course-page--plain">
        <h1 className="visually-hidden">{id}</h1>
        {status === 'loading' && <LoadingState termName={termName} />}
        {status === 'error' && <ErrorState error={error} onRetry={retry} />}
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="course-page course-page--plain not-found">
        <h1 className="not-found__title">{t.course.notFoundTitle}</h1>
        <p>{t.course.notFound(id, termName)}</p>
        <p>
          <BackToResults className="button button--secondary not-found__back" />
        </p>
      </div>
    );
  }

  return (
    <div className="course-page">
      <CourseInfo course={course} />
      <div className="course-page__sections">
        {isStale(term.fetchedAt, now) && (
          <div className="course-page__stale">
            <StaleBanner fetchedAt={term.fetchedAt} now={now} />
          </div>
        )}
        <CourseSections
          key={`${course.id}${filtersKey(filters)}`}
          course={course}
          filters={filters}
          options={options}
          bounds={bounds}
          fresh={ageParts(term.fetchedAt, now)}
        />
      </div>
    </div>
  );
}
