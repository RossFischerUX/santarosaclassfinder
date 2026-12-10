import { useEffect, useRef, useState } from 'react';
import { t } from '../strings/index.js';
import CourseList from './CourseList.jsx';

const NAMES_LISTED = 4;

// Courses that mention a topic only in their description (search.png): named in one short
// paragraph below the main results, with a button that shows them as cards.
export default function DescriptionMatches({ hits, bounds, linkSearch }) {
  const [open, setOpen] = useState(false);
  const names = hits
    .slice(0, NAMES_LISTED)
    .map(({ course }) => t.results.courseName(course.id, course.title, course.noncredit));

  return (
    <section className="description-matches" aria-labelledby="description-matches">
      <h2 className="description-matches__title" id="description-matches">{t.results.descriptionHeading}</h2>
      {!open ? (
        <p className="description-matches__body">
          {t.results.descriptionList(names, hits.length - names.length)}{' '}
          <button type="button" className="link-button" onClick={() => setOpen(true)}>
            {t.results.descriptionShow(hits.length)}
          </button>
        </p>
      ) : (
        <OpenList hits={hits} bounds={bounds} linkSearch={linkSearch} />
      )}
    </section>
  );
}

// Mounting moves focus to the first card heading, since the button that opened it is gone.
function OpenList({ hits, bounds, linkSearch }) {
  const ref = useRef(null);
  useEffect(() => {
    ref.current?.querySelector('h3')?.focus();
  }, []);
  return (
    <div ref={ref}>
      <CourseList hits={hits} bounds={bounds} linkSearch={linkSearch} labelFor={(hit) => t.results.mentions(hit.topics)} />
    </div>
  );
}
