import { t } from '../strings/index.js';

// The left column of a time-first row (design/refresh "Section row"): one block per meeting pattern,
// start time large, "to 10:15 AM" under it, days in caps, blocks divided by a dashed line. With no
// weekly times, the words that say so ("Online, self-paced", "Times arranged with the instructor").
// schedule: sectionTimeBlocks(section).
export default function TimeColumn({ schedule }) {
  const { blocks, untimed, moreTimes } = schedule;
  return (
    <div className="time-col">
      {blocks.map((b, i) => (
        <p className="time-col__block" key={i}>
          {b.label && <span className="time-col__label">{b.label}</span>}
          <span className="time-col__start">{b.start}</span>
          <span className="time-col__end">{b.end}</span>
          <span className="time-col__days">{b.days}</span>
        </p>
      ))}
      {untimed && <p className="time-col__untimed">{untimed}</p>}
      {moreTimes > 0 && <p className="time-col__more">{t.format.moreTimes(moreTimes)}</p>}
    </div>
  );
}
