import { useState } from 'react';
import { t } from '../strings/index.js';
import { useShortlist } from '../data/Shortlist.jsx';
import { saveGroup } from '../lib/shortlist.js';
import { HeartIcon } from './Icons.jsx';

// The heart on a section row. aria-pressed says whether it's saved; the name says what it saves
// ("Save ENGL C1000, CRN 31855"; a lab names its lecture too). describedBy points at the row's
// conflict line. A short pop on save (none with reduced motion).
export default function SaveHeart({ course, section, describedBy, onFocus, onBlur }) {
  const { isSaved, toggle } = useShortlist();
  const [pop, setPop] = useState(false);
  const group = saveGroup(course.sections, section);
  if (group.kind === 'lecture-choose') return null;
  const saved = isSaved(section.crn);
  const label =
    group.kind === 'lab'
      ? t.section.saveLab(course.id, section.crn, group.lecture.crn)
      : group.kind === 'pair'
        ? t.section.savePair(course.id, section.crn, group.lab.crn)
        : t.section.save(course.id, section.crn);

  return (
    <button
      type="button"
      className={`heart-button${saved ? ' is-saved' : ''}${pop ? ' is-popping' : ''}`}
      aria-pressed={saved}
      aria-label={label}
      aria-describedby={describedBy}
      onFocus={onFocus}
      onBlur={onBlur}
      onClick={() => {
        if (!saved) setPop(true);
        toggle(course, section);
      }}
      onAnimationEnd={() => setPop(false)}
    >
      <HeartIcon size={24} filled={saved} />
    </button>
  );
}
