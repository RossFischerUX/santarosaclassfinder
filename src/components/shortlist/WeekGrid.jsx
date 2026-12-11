import { useLayoutEffect, useRef, useState } from 'react';
import { t } from '../../strings/index.js';
import { formatDayAndDate, formatTimeRange, sectionHeadline } from '../../lib/format.js';
import { useMediaQuery } from '../../data/Desktop.jsx';
import WeekGroupSheet from './WeekGroupSheet.jsx';
import { groupCrowded, layoutDay, layoutDayCompact, meetingBlocks, minutesToHhmm, weekBlocks, weekFrame, weekRows } from '../../lib/shortlist.js';
import { WarningIcon } from '../Icons.jsx';

const hhmm = (mins) => minutesToHhmm(mins);
// The hour labels' column (app.css --mockup-week-label-col).
const LABEL_COL = 32;
// The rail's hour heights (app.css --mockup-rail-hour, --mockup-rail-hour-short).
const RAIL_HOUR = 32;
const RAIL_HOUR_SHORT = 22;
// The schedule page's hour (app.css --mockup-week-hour), and on phones when the week covers more than
// 6 hours, a shorter one so the week isn't taller than the screen (Ross's review).
const PAGE_HOUR = 56;
const PHONE_HOUR_SHORT = 40;
// "5:00" on a block (the times are in the list right after the grid).
const clock = (mins) => t.format.clock(Math.floor(mins / 60) % 12 || 12, mins % 60);
// A block's course codes, subject and number ("NRM 72"): each code on its own line, and a narrow
// block may break between subject and number, never inside either.
// warn: a warning icon before the first code (a time conflict). max: codes that fit; the rest become "+2".
function Codes({ codes, warn = false, max = Infinity }) {
  const shown = codes.length > max ? codes.slice(0, Math.max(1, max)) : codes;
  const more = codes.length - shown.length;
  return shown.map((code, i) => (
    <span key={code} className="week__code">
      {warn && i === 0 && <WarningIcon size={11} />}
      {code}
      {more > 0 && i === shown.length - 1 && ` ${t.shortlist.weekMore(more)}`}
    </span>
  ));
}
// A merged group on the phone week: "[warning] 3 classes", and the time range when the block is tall enough.
// A button (at least 44 px tall) that opens the list of those classes.
function GroupBlock({ id, b, di, y, day, highlighted, onOpen, hourPx }) {
  const time = formatTimeRange(hhmm(b.start), hhmm(b.end));
  const tall = (y(b.end) - y(b.start)) * hourPx >= 4 * 13 + 6; // label and a two-line time
  return (
    <button
      type="button"
      id={id}
      className={`week__block week__group${b.conflict ? ' is-conflict' : ''}${highlighted ? ' is-highlighted' : ''}`}
      style={{ '--day': di, '--lane': 0, '--lanes': 1, '--top': y(b.start), '--len': y(b.end) - y(b.start) }}
      aria-label={t.shortlist.weekGroupLabel(b.count, day, time)}
      onClick={() => onOpen(t.shortlist.weekGroupTitle(b.count, day, time))}
    >
      <span className="week__code">{b.conflict && <WarningIcon size={11} />}{t.shortlist.weekGroup(b.count)}</span>
      {tall && <span className="week__time"> {time}</span>}
    </button>
  );
}

// The course title under a merged-layout (rail) block's code.
function BlockTitle({ entries, crn }) {
  const title = entries.find((e) => e.crn === crn)?.title;
  return title ? <span className="week__title">{title}</span> : null;
}
// "7a", "12p" (design/refresh "Week grid": serif hour labels).
const hourLabel = (h) => t.format.hourShort(h % 12 === 0 ? 12 : h % 12, h % 24 >= 12);

// The week, Mon–Fri plus Sat/Sun only when something meets then, from the earliest start to the
// latest end in whole hours. Overlapping blocks sit side by side, amber with a warning icon when they clash.
// The drawing is hidden from screen readers; the same facts are listed by day in text right after
// it. Sections without weekly times and one-day meetings are listed under the grid, not drawn.
// entries: [{ crn, code, section }].
// compact (the desktop rail): clashing blocks merge into one amber block naming both courses, blocks
// show course codes without times, and what isn't drawn is said in one sentence. preview: entries drawn as dashed
// blocks on top (a hovered or focused section; hidden from screen readers like the rest of the drawing).
// highlight: a CRN whose blocks stand out (ring) while the others dim: the shortlist page's checklist
// row or the rail row being hovered or focused (useWeekHighlight). Never color alone: the ring is thick and
// the rest fade; a preview block (dashed) stays as it is, so a rail highlight and a results preview can show together.
// Titles: a block names its course under the code when the week is wide enough (CSS container query
// on .week: about 76 px a day) and the block is tall enough for one more line; phones and the
// narrow rail keep codes only.
// Phone week (under 768 px, the shortlist page): a crowded run of overlapping classes (3+, or 2 when a
// lane would be under MIN_LANE px) is one "[warning] N classes" button that opens WeekGroupSheet.
// onRemove(crn) / readOnly: what the sheet's hearts do.
const PHONE_QUERY = '(max-width: 767px)';
const MIN_LANE = 64; // px a lane needs to show "ENGL C1000" at the block's 11 px bold

export default function WeekGrid({ entries, compact = false, preview = [], headingId = 'week-heading', highlight = null, onRemove, readOnly = false }) {
  const phone = useMediaQuery(PHONE_QUERY);
  const groupOn = phone && !compact;
  const gridRef = useRef(null);
  const [gridWidth, setGridWidth] = useState(0);
  useLayoutEffect(() => {
    const el = gridRef.current;
    if (!groupOn || !el || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(() => setGridWidth(el.clientWidth));
    ro.observe(el);
    setGridWidth(el.clientWidth);
    return () => ro.disconnect();
  }, [groupOn]);
  // The open group: { crns, title, returnId }.
  const [openGroup, setOpenGroup] = useState(null);

  const blocks = weekBlocks(entries);
  const previewBlocks = weekBlocks(preview).map((b) => ({ ...b, conflict: false }));
  const frame = weekFrame([blocks, previewBlocks]);
  const { rows, height, y } = weekRows(frame, [...blocks, ...previewBlocks]);
  // The narrow rail uses shorter hours when the day is long (desktop-railstates: 8 AM–8 PM).
  const shortHours = compact && height > 6;
  const phoneShort = groupOn && height > 6;
  const hourStyle = compact
    ? { '--mockup-week-hour': shortHours ? 'var(--mockup-rail-hour-short)' : 'var(--mockup-rail-hour)' }
    : phoneShort ? { '--mockup-week-hour': `${PHONE_HOUR_SHORT}px` } : null;
  // px an hour: app.css --mockup-rail-hour-short / --mockup-rail-hour on the rail, --mockup-week-hour on the page.
  const hourPx = compact ? (shortHours ? RAIL_HOUR_SHORT : RAIL_HOUR) : phoneShort ? PHONE_HOUR_SHORT : PAGE_HOUR;
  // Rail blocks too short for a padded line (a 50- or 75-minute class on short hours) drop their
  // padding and set their lines tighter so the code still fits (.is-short).
  const isShort = (b) => compact && (y(b.end) - y(b.start)) * hourPx < 3 + 14 + 3 + 8;
  // How many course codes fit in a merged (clashing) rail block: two lines each (subject, number)
  // at 14 px a line (app.css .week--compact .week__block). The clash is named in full above the week.
  const codesThatFit = (b) => Math.floor(((y(b.end) - y(b.start)) * hourPx - 6) / 28);
  // Room for the title line: the block's height in px against its lines (app.css .week__block):
  // the rail: code + title at 14 px a line; the page: code + title + start time at 13 px.
  const titleFits = (b) => (y(b.end) - y(b.start)) * hourPx >= (compact ? 2 * 14 + 6 : 3 * 13 + 6 + 13);
  const tooNarrow = (lanes) => {
    const col = (gridWidth - LABEL_COL) / frame.days.length;
    return gridWidth > 0 && col / lanes - 4 < MIN_LANE;
  };
  const layoutFor = (dayBlocks) => (groupOn ? groupCrowded(dayBlocks, { tooNarrow }) : layoutDay(dayBlocks));
  const blockClass = (b, crns) =>
    `${b.conflict ? ' is-conflict' : ''}${highlight && crns.includes(highlight) ? ' is-highlighted' : ''}`;
  const oneDay = entries.flatMap((e) =>
    meetingBlocks(e.section).filter((b) => !b.weekly).map((b) => ({ ...b, code: e.code, title: e.title, crn: e.crn })),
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
          <div ref={gridRef} className={`week__grid${highlight && blocks.some((b) => b.crn === highlight) ? ' has-highlight' : ''}`} style={{ '--days': frame.days.length, '--hours': height, ...hourStyle }}>
            {/* The drawing is hidden from screen readers (the list below says the same); only the
                phone's merged-group buttons are reachable. */}
            <div className="week__head" aria-hidden="true">
              <span />
              {frame.days.map((d) => (
                <span key={d}>{dayName(d)}</span>
              ))}
            </div>
            <div className="week__body">
              {rows.map((r) =>
                r.kind === 'hour' ? (
                  <div key={r.hour} aria-hidden="true" className="week__hour" style={{ '--at': r.at }}>
                    <span>{hourLabel(r.hour)}</span>
                  </div>
                ) : (
                  <div key={`fold-${r.from}`} aria-hidden="true" className="week__hour week__fold" style={{ '--at': r.at }}>
                    <span>{t.shortlist.weekFold(hourLabel(r.from), hourLabel(r.to))}</span>
                  </div>
                ),
              )}
              <div className="week__hour week__hour--end" aria-hidden="true" style={{ '--at': height }} />
              {compact && frame.days.map((d, di) =>
                layoutDayCompact(blocks.filter((b) => b.day === d)).map((b) => (
                  <div
                    aria-hidden="true"
                    key={`${b.crns.join('-')}-${d}-${b.start}`}
                    className={`week__block${blockClass(b, b.crns)}${isShort(b) ? ' is-short' : ''}`}
                    style={{
                      '--day': di,
                      '--lane': b.lane,
                      '--lanes': b.lanes,
                      '--top': y(b.start),
                      '--len': y(b.end) - y(b.start) || (b.end - b.start) / 60,
                    }}
                  >
                    <Codes codes={b.codes} warn={b.conflict} max={codesThatFit(b)} />
                    {b.codes.length === 1 && b.lanes === 1 && titleFits(b) && <BlockTitle entries={entries} crn={b.crns[0]} />}
                  </div>
                )),
              )}
              {!compact && frame.days.map((d, di) =>
                layoutFor(blocks.filter((b) => b.day === d)).map((b) => b.group ? (
                  <GroupBlock
                    key={`group-${d}-${b.start}`}
                    id={`week-group-${d}-${b.start}`}
                    b={b}
                    di={di}
                    y={y}
                    hourPx={hourPx}
                    day={dayName(d)}
                    highlighted={!!highlight && b.crns.includes(highlight)}
                    onOpen={(title) => setOpenGroup({ crns: b.crns, title, returnId: `week-group-${d}-${b.start}` })}
                  />
                ) : (
                  <div
                    aria-hidden="true"
                    key={`${b.crn}-${d}-${b.start}`}
                    className={`week__block${blockClass(b, [b.crn])}`}
                    style={{
                      '--day': di,
                      '--lane': b.lane,
                      '--lanes': b.lanes,
                      '--top': y(b.start),
                      '--len': y(b.end) - y(b.start) || (b.end - b.start) / 60,
                    }}
                  >
                    <Codes codes={[b.code]} warn={b.conflict} />
                    {b.lanes === 1 && b.title && titleFits(b) && <span className="week__title">{b.title}</span>}
                    {b.lanes === 1 && <span className="week__time">{clock(b.start)}</span>}
                  </div>
                )),
              )}
              {previewBlocks.map((b) => (
                <div
                  aria-hidden="true"
                  key={`preview-${b.crn}-${b.day}-${b.start}`}
                  className={`week__block week__block--preview${isShort(b) ? ' is-short' : ''}`}
                  style={{
                    '--day': frame.days.indexOf(b.day),
                    '--lane': 0,
                    '--lanes': 1,
                    '--top': y(b.start),
                    '--len': y(b.end) - y(b.start) || (b.end - b.start) / 60,
                  }}
                >
                  <Codes codes={[b.code]} />
                  {b.title && titleFits(b) && <span className="week__title">{b.title}</span>}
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
      {openGroup && (
        <WeekGroupSheet
          title={openGroup.title}
          entries={entries.filter((e) => openGroup.crns.includes(e.crn))}
          onClose={() => setOpenGroup(null)}
          onRemove={onRemove}
          readOnly={readOnly}
          returnFocus={() =>
            // Back to the block; if removing broke the group up, to the page title.
            (document.getElementById(openGroup.returnId) ?? document.querySelector('h1[tabindex="-1"]'))?.focus()
          }
        />
      )}
      {compact && untimed.length > 0 && <p className="week__note">{t.rail.notOnGrid(untimed.map((e) => e.code))}</p>}
      {compact && oneDayOnly.length > 0 && <p className="week__note">{t.rail.oneDayOnly(oneDayOnly)}</p>}
      {!compact && untimed.length > 0 && (
        <div className="week__extra">
          <h3 className="week__extra-title">{t.shortlist.noSetTimesTitle}</h3>
          <ul>
            {untimed.map((e) => (
              <li key={e.crn}>{t.shortlist.noSetTimesItem(e.code, sectionHeadline(e.section, { maxTimed: 0 }).lines.join(t.format.sep), e.title)}</li>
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
                {t.shortlist.noSetTimesItem(b.code, `${formatDayAndDate(b.from)}, ${formatTimeRange(hhmm(b.start), hhmm(b.end))}`, b.title)}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
