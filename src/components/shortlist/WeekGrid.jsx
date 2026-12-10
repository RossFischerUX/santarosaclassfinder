import { t } from '../../strings/index.js';
import { formatDayAndDate, formatTimeRange, sectionHeadline } from '../../lib/format.js';
import { layoutDay, layoutDayCompact, meetingBlocks, minutesToHhmm, weekBlocks, weekFrame, weekRows } from '../../lib/shortlist.js';

const hhmm = (mins) => minutesToHhmm(mins);
// "5:00" on a block (the times are in the list right after the grid).
const clock = (mins) => t.format.clock(Math.floor(mins / 60) % 12 || 12, mins % 60);
const hourLabel = (h) => {
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12} ${t.format.meridiem(h % 24 >= 12)}`;
};

// The week, Mon–Fri plus Sat/Sun only when something meets then, from the earliest start to the
// latest end in whole hours. Overlapping blocks sit side by side, amber with ⚠ when they clash.
// The drawing is hidden from screen readers; the same facts are listed by day in text right after
// it. Sections without weekly times and one-day meetings are listed under the grid, not drawn.
// entries: [{ crn, code, section }].
// compact (the desktop rail): clashing blocks merge into one amber block naming both subjects, blocks
// show subjects only, and what isn't drawn is said in one sentence. preview: entries drawn as dashed
// blocks on top (a hovered or focused section; hidden from screen readers like the rest of the drawing).
export default function WeekGrid({ entries, compact = false, preview = [], headingId = 'week-heading' }) {
  const blocks = weekBlocks(entries);
  const previewBlocks = weekBlocks(preview).map((b) => ({ ...b, conflict: false }));
  const frame = weekFrame([blocks, previewBlocks]);
  const { rows, height, y } = weekRows(frame, [...blocks, ...previewBlocks]);
  // The narrow rail uses shorter hours when the day is long (desktop-railstates: 8 AM–8 PM).
  const hourStyle = compact ? { '--mockup-week-hour': height > 6 ? 'var(--mockup-rail-hour-short)' : 'var(--mockup-rail-hour)' } : null;
  const oneDay = entries.flatMap((e) =>
    meetingBlocks(e.section).filter((b) => !b.weekly).map((b) => ({ ...b, code: e.code, crn: e.crn })),
  );
  const untimed = entries.filter((e) => !blocks.some((b) => b.crn === e.crn) && !oneDay.some((b) => b.crn === e.crn));
  const dayName = (d) => t.format.days[d];
  // Compact: sections with only one-day meetings (not drawn) are named in a sentence.
  const oneDayOnly = [...new Set(oneDay.filter((b) => !blocks.some((x) => x.crn === b.crn)).map((b) => b.code))];

  return (
    <section className={`week${compact ? ' week--compact' : ''}${frame.days.length > 5 ? ' week--weekend' : ''}`} aria-labelledby={headingId}>
      <h2 className="visually-hidden" id={headingId}>{t.shortlist.weekLabel}</h2>
      {blocks.length + previewBlocks.length > 0 && (
        <>
          <div className="week__grid" aria-hidden="true" style={{ '--days': frame.days.length, '--hours': height, ...hourStyle }}>
            <div className="week__head">
              <span />
              {frame.days.map((d) => (
                <span key={d}>{dayName(d)}</span>
              ))}
            </div>
            <div className="week__body">
              {rows.map((r) =>
                r.kind === 'hour' ? (
                  <div key={r.hour} className="week__hour" style={{ '--at': r.at }}>
                    <span>{hourLabel(r.hour)}</span>
                  </div>
                ) : (
                  <div key={`fold-${r.from}`} className="week__hour week__fold" style={{ '--at': r.at }}>
                    <span>{t.shortlist.weekFold(hourLabel(r.from), hourLabel(r.to))}</span>
                  </div>
                ),
              )}
              <div className="week__hour" style={{ '--at': height }} />
              {compact && frame.days.map((d, di) =>
                layoutDayCompact(blocks.filter((b) => b.day === d)).map((b) => (
                  <div
                    key={`${b.crns.join('-')}-${d}-${b.start}`}
                    className={`week__block${b.conflict ? ' is-conflict' : ''}`}
                    style={{
                      '--day': di,
                      '--lane': b.lane,
                      '--lanes': b.lanes,
                      '--top': y(b.start),
                      '--len': y(b.end) - y(b.start) || (b.end - b.start) / 60,
                    }}
                  >
                    {b.conflict && <span>⚠ </span>}
                    {b.codes.join(' ')}
                  </div>
                )),
              )}
              {!compact && frame.days.map((d, di) =>
                layoutDay(blocks.filter((b) => b.day === d)).map((b) => (
                  <div
                    key={`${b.crn}-${d}-${b.start}`}
                    className={`week__block${b.conflict ? ' is-conflict' : ''}`}
                    style={{
                      '--day': di,
                      '--lane': b.lane,
                      '--lanes': b.lanes,
                      '--top': y(b.start),
                      '--len': y(b.end) - y(b.start) || (b.end - b.start) / 60,
                    }}
                  >
                    {b.conflict && <span>⚠ </span>}
                    {b.lanes > 1 ? b.code.split(' ')[0] : b.code} {clock(b.start)}
                  </div>
                )),
              )}
              {previewBlocks.map((b) => (
                <div
                  key={`preview-${b.crn}-${b.day}-${b.start}`}
                  className="week__block week__block--preview"
                  style={{
                    '--day': frame.days.indexOf(b.day),
                    '--lane': 0,
                    '--lanes': 1,
                    '--top': y(b.start),
                    '--len': y(b.end) - y(b.start) || (b.end - b.start) / 60,
                  }}
                >
                  {compact ? b.code.split(' ')[0] : b.code}
                </div>
              ))}
            </div>
          </div>
          <ul className="visually-hidden">
            {frame.days.map((d) => {
              const today = blocks.filter((b) => b.day === d).sort((a, b) => a.start - b.start);
              if (!today.length) return null;
              return (
                <li key={d}>
                  {t.shortlist.weekDay(
                    dayName(d),
                    today.map((b) => t.shortlist.weekItem(b.code, formatTimeRange(hhmm(b.start), hhmm(b.end)), b.conflict)),
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}
      {compact && untimed.length > 0 && <p className="week__note">{t.rail.notOnGrid(untimed.map((e) => e.code))}</p>}
      {compact && oneDayOnly.length > 0 && <p className="week__note">{t.rail.oneDayOnly(oneDayOnly)}</p>}
      {!compact && untimed.length > 0 && (
        <div className="week__extra">
          <h3 className="week__extra-title">{t.shortlist.noSetTimesTitle}</h3>
          <ul>
            {untimed.map((e) => (
              <li key={e.crn}>{t.shortlist.noSetTimesItem(e.code, sectionHeadline(e.section, { maxTimed: 0 }).lines.join(t.format.sep))}</li>
            ))}
          </ul>
        </div>
      )}
      {!compact && oneDay.length > 0 && (
        <div className="week__extra">
          <h3 className="week__extra-title">{t.shortlist.oneDayTitle}</h3>
          <ul>
            {oneDay.map((b) => (
              <li key={`${b.crn}-${b.from}-${b.start}`}>
                {t.shortlist.noSetTimesItem(b.code, `${formatDayAndDate(b.from)}, ${formatTimeRange(hhmm(b.start), hhmm(b.end))}`)}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
