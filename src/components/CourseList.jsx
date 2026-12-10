import { useEffect, useRef, useState } from 'react';
import { t } from '../strings/index.js';
import CourseCard from './CourseCard.jsx';

export const PAGE_SIZE = 20;

// Course cards, PAGE_SIZE at a time, with "Show N more courses". After showing more, focus moves
// to the first new course heading (design/README.md). The parent remounts the list (key) when the
// search changes, which starts it again at one page.
// fade: the list was remounted by a filter change, so it fades in (spec "Motion"). Read once at mount.
export default function CourseList({ hits, bounds, labelFor, linkSearch = '', ariaLabel, pageSize = PAGE_SIZE, fade = false }) {
  const [visible, setVisible] = useState(pageSize);
  const [fadeIn] = useState(fade);
  const focusIndex = useRef(null);
  const headings = useRef([]);

  useEffect(() => {
    if (focusIndex.current != null) {
      headings.current[focusIndex.current]?.focus();
      focusIndex.current = null;
    }
  }, [visible]);

  const shown = hits.slice(0, visible);
  const remaining = hits.length - shown.length;

  const showMore = () => {
    focusIndex.current = visible;
    setVisible(visible + pageSize);
  };

  return (
    <>
      <ul className={`course-list${fadeIn ? ' results-fade' : ''}`} aria-label={ariaLabel}>
        {shown.map((hit, i) => (
          <li key={hit.course.id}>
            <CourseCard
              course={hit.course}
              sections={hit.sections}
              linkSearch={linkSearch}
              bounds={bounds}
              matchLabel={labelFor?.(hit)}
              ref={(el) => (headings.current[i] = el)}
            />
          </li>
        ))}
      </ul>
      {remaining > 0 && (
        <button type="button" className="button button--secondary show-more" onClick={showMore}>
          {t.results.showMore(Math.min(pageSize, remaining))}
        </button>
      )}
    </>
  );
}
