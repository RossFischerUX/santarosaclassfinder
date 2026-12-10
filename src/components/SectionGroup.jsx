import { useEffect, useRef, useState } from 'react';
import { t } from '../strings/index.js';
import { sectionsIn } from '../lib/course.js';
import SectionRow from './SectionRow.jsx';

// One group on the course page ("At set times", "No set meeting times"): open sections first, then
// "Show N more sections (waitlisted or full)". After that tap, focus goes to the first new item
// (design/README.md, "Announcements, focus").
export default function SectionGroup({ group, course, bounds, onlyFit = false }) {
  const code = course.id;
  const [expanded, setExpanded] = useState(false);
  const firstNew = useRef(null);
  const focusNext = useRef(false);
  const headingId = `group-${group.key}`;

  useEffect(() => {
    if (expanded && focusNext.current) {
      focusNext.current = false;
      firstNew.current?.focus();
    }
  }, [expanded]);

  const units = expanded ? [...group.open, ...group.more] : group.open;
  const hidden = expanded ? 0 : sectionsIn(group.more);

  return (
    <section className="section-group" aria-labelledby={headingId}>
      <h3 className="section-group__title" id={headingId}>
        {(onlyFit ? t.course.groupHeadingFit : t.course.groupHeading)(t.course.groups[group.key], group.count)}
      </h3>
      {units.length > 0 && (
        <ul className="section-group__list">
          {units.map((u, i) => {
            const isFirstNew = expanded && i === group.open.length;
            const ref = isFirstNew ? firstNew : undefined;
            if (u.section) {
              return (
                <SectionRow key={u.crn} section={u.section} course={course} bounds={bounds} full rowRef={ref} focusable={isFirstNew} />
              );
            }
            return (
              <li key={u.crn} className="linked-pair" ref={ref} tabIndex={isFirstNew ? -1 : undefined}>
                <p className="linked-pair__note">{u.labs.length === 1 ? t.course.linkedOne : t.course.linkedMany(u.labs.length)}</p>
                <ul className="linked-pair__list" aria-label={t.course.linkedLabel(code)}>
                  {[u.lecture, ...u.labs].map((s) => (
                    <SectionRow key={s.crn} section={s} course={course} bounds={bounds} full />
                  ))}
                </ul>
              </li>
            );
          })}
        </ul>
      )}
      {hidden > 0 && (
        <button
          type="button"
          className="button button--secondary section-group__more"
          onClick={() => {
            focusNext.current = true;
            setExpanded(true);
          }}
        >
          {group.outsideCount
            ? t.course.showMoreOutside(hidden, t.course.groupWhere[group.key], group.closed, group.outsideCount)
            : t.course.showMore(hidden)}
        </button>
      )}
    </section>
  );
}
