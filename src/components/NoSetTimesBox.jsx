import { useState } from 'react';
import { t } from '../strings/index.js';
import CourseList from './CourseList.jsx';

// "Plus 115 sections with no set meeting times" (results.png): while a day or time filter is on,
// sections without set weekly times (self-paced online, arranged with the instructor, one-day only)
// wait here instead of mixing into the timed results. "Fit your schedule" is said only of
// self-paced online sections. The button shows them as cards right below.
export default function NoSetTimesBox({ hits, box, bounds, linkSearch, fade = false }) {
  const [open, setOpen] = useState(false);
  const [fadeIn] = useState(fade);
  const w = t.filters.noSetTimes;
  const onlySelfPaced = box.selfPaced === box.sections;
  return (
    <>
      <section className={`no-set-times${fadeIn ? ' results-fade' : ''}`} aria-labelledby="no-set-times-heading">
        <h2 className="no-set-times__title" id="no-set-times-heading">{w.heading(box.sections)}</h2>
        <p className="no-set-times__body">{onlySelfPaced ? w.selfPacedOnly(box.courses) : w.mixed(box)}</p>
        <button
          type="button"
          className="link-button no-set-times__button"
          aria-expanded={open}
          aria-controls="no-set-times-list"
          onClick={() => setOpen(!open)}
        >
          {open ? w.hide : w.show(box.sections)}
        </button>
      </section>
      <div id="no-set-times-list" hidden={!open}>
        {open && <CourseList hits={hits} bounds={bounds} linkSearch={linkSearch} ariaLabel={w.listHeading} />}
      </div>
    </>
  );
}
