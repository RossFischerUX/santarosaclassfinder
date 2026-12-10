import { useMemo, useState } from 'react';
import { t } from '../strings/index.js';
import { detailGroups, seatSummary } from '../lib/course.js';
import { filterChips } from '../lib/filters.js';
import { useAnnounce } from './Announcer.jsx';
import ExternalLink from './ExternalLink.jsx';
import SectionGroup from './SectionGroup.jsx';

// The sections column of the detail page: count and seats, Register link, "Only sections that fit
// your filters" (only when the address carries filters; on by default), then the two groups.
// The parent keys this by course and filters, so the box starts checked again for each.
export default function CourseSections({ course, filters, options, bounds, fresh }) {
  const [onlyFit, setOnlyFit] = useState(true);
  const announce = useAnnounce();
  const result = useMemo(() => detailGroups(course, filters, { onlyFit }), [course, filters, onlyFit]);
  const seats = seatSummary(course.sections);
  const total = course.sections.length;
  const chips = result.filtersOn ? filterChips(filters, options).map((c) => c.label).join(t.format.sep) : '';
  const groups = result.groups.filter((g) => g.count > 0 || g.more.length > 0);
  const noneFit = result.groups.every((g) => g.count === 0);

  const toggle = (e) => {
    const next = e.target.checked;
    setOnlyFit(next);
    const shown = detailGroups(course, filters, { onlyFit: next }).shownSections;
    announce(t.course.sectionsHeading(shown));
  };

  return (
    <section className="course-sections" aria-labelledby="sections">
      <div className="course-sections__head">
        <h2 className="course-band__title" id="sections" tabIndex={-1}>{t.course.sectionsHeading(total)}</h2>
        <p className="course-sections__summary">
          {[t.course.seatSummary(seats), fresh && t.results.seatsAsOfLower(fresh)].filter(Boolean).join(t.format.sep)}
        </p>
        <ExternalLink href={t.links.bearCubHubRegister} className="course-sections__register">
          {t.course.register}
        </ExternalLink>
        {result.filtersOn && (
          <div className="fit-toggle">
            <label className="fit-toggle__label">
              <input type="checkbox" checked={onlyFit} onChange={toggle} aria-describedby="fit-hint" />
              <span>{t.course.onlyFit}</span>
            </label>
            <p className="fit-toggle__hint" id="fit-hint">{t.course.onlyFitHint(result.notFitting, chips)}</p>
          </div>
        )}
      </div>
      {noneFit && <p className="course-sections__none">{t.course.noneFit}</p>}
      {groups.map((g) => (
        <SectionGroup key={g.key} group={g} course={course} bounds={bounds} onlyFit={result.onlyFit} />
      ))}
    </section>
  );
}
