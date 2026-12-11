import { createContext, useContext, useId, useState } from 'react';
import { t } from '../strings/index.js';
import {
  DAYS,
  FORMATS,
  TIME_KEYS,
  UNIT_BUCKETS,
  campusLabel,
  countValue,
  formatMinutes,
  geLabel,
  rangeLabel,
  unitsLabel,
} from '../lib/filters.js';
import { ChevronDownIcon } from './Icons.jsx';

// Every filter group, in the spec's order: Days & times, Open seats only, Format, Counts for,
// Campus, Units, More. Controlled: `filters` in, `onChange(next)` out, `counts` from
// filterCounts(). Used by the phone sheet (applies on "Show N") and later by the desktop panel
// (applies live, build task 8). Checkboxes only: nothing here applies anything by itself.

// The no-results suggestion being hovered or focused ({ group, option }, src/lib/noResults.js):
// the desktop panel draws a dashed outline and a "Suggested change" label on that control.
const HighlightContext = createContext(null);
const useSuggested = (group, option) => {
  const h = useContext(HighlightContext);
  return !!h && h.group === group && (option === undefined || h.option === option);
};
function SuggestedLabel({ on }) {
  return on ? <span className="suggest-label" aria-hidden="true">{t.panels.suggested}</span> : null;
}

const toggle = (list, x) => (list.includes(x) ? list.filter((y) => y !== x) : [...list, x]);

// "+66" / "9" on screen; "adds 66 sections" / "9 sections" for screen readers.
function OptionCount({ count }) {
  const { value, adds } = countValue(count);
  return (
    <span className="option-count">
      <span aria-hidden="true">{adds ? t.filters.add(value) : t.filters.number(value)}</span>
      <span className="visually-hidden">{`, ${adds ? t.filters.addSr(value) : t.filters.countSr(value)}`}</span>
    </span>
  );
}

// An option that would leave or add 0 sections stays focusable but does nothing (aria-disabled).
// A checked option can always be unchecked.
const isDead = (checked, count) => !checked && countValue(count).value === 0;

// A label with a shorter form for the desktop panel's narrow column ("Times arranged"); CSS shows one.
function Label({ label, short }) {
  if (!short) return label;
  return (
    <>
      <span className="label-long">{label}</span>
      <span className="label-short">{short}</span>
    </>
  );
}

// hideCount: the count still decides a dead (zero) row but isn't shown (Open seats only: its line
// already says what it does).
function CheckRow({ checked, onToggle, label, hint, count, hideCount = false, sub, target }) {
  const dead = isDead(checked, count);
  const suggested = useSuggested(target?.[0], target?.[1]) && !!target;
  return (
    <label className={`check-row${dead ? ' is-dead' : ''}${suggested ? ' is-suggested' : ''}`}>
      <SuggestedLabel on={suggested} />
      <input
        type="checkbox"
        checked={checked}
        aria-disabled={dead || undefined}
        onChange={() => !dead && onToggle()}
      />
      <span className="check-row__text">
        <span>{label}</span>
        {hint && <span className="check-row__hint">{hint}</span>}
        {sub && <span className="check-row__hint">{sub}</span>}
      </span>
      {count && !hideCount && <OptionCount count={count} />}
    </label>
  );
}

function Tile({ checked, onToggle, label, srLabel, hint, count, size, target }) {
  const dead = isDead(checked, count);
  const suggested = useSuggested(target?.[0], target?.[1]) && !!target;
  const { value, adds } = countValue(count);
  // Picked tiles show no "+N"; the plain number is how many of the results meet then.
  const shown = adds ? t.filters.add(value) : t.filters.number(value);
  return (
    <label className={`tile tile--${size}${checked ? ' is-on' : ''}${dead ? ' is-dead' : ''}${suggested ? ' is-suggested' : ''}`}>
      <SuggestedLabel on={suggested} />
      <input type="checkbox" checked={checked} aria-disabled={dead || undefined} onChange={() => !dead && onToggle()} />
      <span className="tile__label">
        {srLabel ? (
          <>
            <span className="visually-hidden">{srLabel}</span>
            <span aria-hidden="true">{label}</span>
          </>
        ) : label}
      </span>
      <span className="tile__hint">
        <span aria-hidden="true">{hint && `${hint}${t.format.sep}`}<span className="tile__count">{shown}</span></span>
        <span className="visually-hidden">
          {hint ? `, ${hint}` : ''}
          {`, ${adds ? t.filters.addSr(value) : t.filters.countSr(value)}`}
        </span>
      </span>
    </label>
  );
}

// A group whose heading is a disclosure button (<h3><button aria-expanded aria-controls>). When
// collapsed, the summary line says what is selected.
export function FilterGroup({ heading, summary, selected, defaultOpen = false, group, children }) {
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();
  const h = useContext(HighlightContext);
  // Outline the whole group when the suggestion changes the whole group, or its option is hidden.
  const suggested = !!h && !!group && h.group === group && (h.option == null || !open);
  return (
    <section className={`filter-group${suggested ? ' is-suggested' : ''}`}>
      <SuggestedLabel on={suggested} />
      <h3 className="filter-group__heading">
        <button
          type="button"
          id={`${id}-button`}
          aria-expanded={open}
          aria-controls={`${id}-panel`}
          onClick={() => setOpen(!open)}
        >
          <span className="filter-group__titles">
            <span className="filter-group__title">{heading}</span>
            {!open && summary && <span className="visually-hidden">, </span>}
            {!open && summary && (
              <span className={`filter-group__summary${selected ? ' is-selected' : ''}`}>{summary}</span>
            )}
          </span>
          <span className={`filter-group__chevron${open ? ' is-open' : ''}`}><ChevronDownIcon size={20} /></span>
        </button>
      </h3>
      <div className="filter-group__panel" id={`${id}-panel`} role="group" aria-labelledby={`${id}-button`} hidden={!open}>
        {children}
      </div>
    </section>
  );
}

// Half-hour steps from 6 AM to midnight for "Set exact times instead".
const STEPS = Array.from({ length: 37 }, (_, i) => 6 * 60 + i * 30);

function RangePicker({ range, onChange }) {
  const id = useId();
  const label = (m) => {
    const x = formatMinutes(m);
    return t.filters.dayTime.clock(x.text, x.mer);
  };
  return (
    <div className="range-picker">
      <label htmlFor={`${id}-from`}>
        <span className="range-picker__label">{t.filters.dayTime.from}</span>
        <select
          id={`${id}-from`}
          value={range.from}
          onChange={(e) => {
            const from = Number(e.target.value);
            onChange({ from, to: Math.max(range.to, from + 30) });
          }}
        >
          {STEPS.slice(0, -1).map((m) => <option key={m} value={m}>{label(m)}</option>)}
        </select>
      </label>
      <label htmlFor={`${id}-to`}>
        <span className="range-picker__label">{t.filters.dayTime.to}</span>
        <select id={`${id}-to`} value={range.to} onChange={(e) => onChange({ ...range, to: Number(e.target.value) })}>
          {STEPS.filter((m) => m > range.from).map((m) => <option key={m} value={m}>{label(m)}</option>)}
        </select>
      </label>
    </div>
  );
}

export function DayTimeGroup({ filters, counts, onChange }) {
  const w = t.filters.dayTime;
  const daysSuggested = useSuggested('daytime', 'days');
  const rangeSuggested = useSuggested('daytime', 'range');
  const summary = [
    filters.days.length ? t.filters.chips.days(DAYS.filter((d) => filters.days.includes(d)).map((d) => t.format.days[d])) : null,
    filters.range ? rangeLabel(filters.range) : filters.times.map((k) => t.filters.chips.times[k]).join(', ') || null,
  ].filter(Boolean);
  return (
    <FilterGroup heading={w.heading} group="daytime" defaultOpen summary={summary.length ? summary.join(t.format.sep) : w.any} selected={summary.length > 0}>
      <fieldset className={`tile-set${daysSuggested ? ' is-suggested' : ''}`}>
        <SuggestedLabel on={daysSuggested} />
        <legend>{w.days}</legend>
        <div className="tile-grid tile-grid--days">
          {DAYS.map((d) => (
            <Tile
              key={d}
              size="day"
              checked={filters.days.includes(d)}
              onToggle={() => onChange({ ...filters, days: toggle(filters.days, d) })}
              label={t.format.days[d]}
              srLabel={w.dayNames[d]}
              count={counts.days[d]}
            />
          ))}
        </div>
      </fieldset>
      <fieldset className="tile-set">
        <legend>{w.times}</legend>
        {filters.range ? (
          <>
            <div className={rangeSuggested ? 'is-suggested' : undefined}>
              <SuggestedLabel on={rangeSuggested} />
              <RangePicker range={filters.range} onChange={(range) => onChange({ ...filters, range })} />
            </div>
            <p className="filter-group__note">{w.rangeCount(counts.range?.n ?? 0)}</p>
          </>
        ) : (
          <div className="tile-grid tile-grid--times">
            {TIME_KEYS.map((k) => (
              <Tile
                key={k}
                size="time"
                checked={filters.times.includes(k)}
                onToggle={() => onChange({ ...filters, times: toggle(filters.times, k) })}
                label={w.tiles[k].label}
                hint={w.tiles[k].hint}
                count={counts.times[k]}
                target={['daytime', k]}
              />
            ))}
          </div>
        )}
      </fieldset>
      <button
        type="button"
        className="link-button filter-group__switch"
        onClick={() =>
          onChange(filters.range ? { ...filters, range: null } : { ...filters, times: [], range: { from: 8 * 60, to: 17 * 60 } })
        }
      >
        {filters.range ? w.useTiles : w.exact}
      </button>
    </FilterGroup>
  );
}

export function OpenSeatsRow({ filters, counts, onChange }) {
  const w = t.filters.open;
  return (
    <div className="filter-single">
      <CheckRow
        checked={filters.open}
        onToggle={() => onChange({ ...filters, open: !filters.open })}
        label={w.label}
        sub={w.hides(counts.hidesFull)}
        count={counts.open}
        hideCount
        target={['open', 'open']}
      />
    </div>
  );
}

export function FormatGroup({ filters, counts, onChange }) {
  const all = filters.formats.length === FORMATS.length;
  const names = FORMATS.filter((k) => filters.formats.includes(k)).map((k) => t.filters.formats[k].label);
  return (
    <FilterGroup heading={t.filters.formatHeading} group="formats" defaultOpen summary={all ? t.filters.allFormats : names.join(', ') || t.filters.chips.formats([])} selected={!all}>
      {FORMATS.map((k) => (
        <CheckRow
          key={k}
          checked={filters.formats.includes(k)}
          onToggle={() => onChange({ ...filters, formats: toggle(filters.formats, k) })}
          label={t.filters.formats[k].label}
          hint={t.filters.formats[k].hint}
          count={counts.formats[k]}
          target={['formats', k]}
        />
      ))}
    </FilterGroup>
  );
}

// Collapsed summary for an OR group: what's selected and the number of results, or else "Any …".
function orSummary(picked, labelOf, total, anyText, selectedLabel) {
  if (picked.length) return t.filters.selected(selectedLabel ?? picked.map(labelOf).join(', '), total);
  return anyText;
}

export function GeGroup({ filters, counts, options, onChange, total }) {
  return (
    <FilterGroup
      heading={t.filters.geHeading}
      group="ge"
      summary={orSummary(filters.ge, (k) => geLabel(k), total, t.filters.geAny)}
      selected={filters.ge.length > 0}
    >
      {options.geGroups.map((g) => (
        <fieldset key={g.key} className="check-set">
          <legend>{t.filters.geGroups[g.key]}</legend>
          {g.options.map((k) => (
            <CheckRow
              key={k}
              checked={filters.ge.includes(k)}
              onToggle={() => onChange({ ...filters, ge: toggle(filters.ge, k) })}
              label={geLabel(k)}
              count={counts.ge[k] ?? { n: 0 }}
              target={['ge', k]}
            />
          ))}
        </fieldset>
      ))}
    </FilterGroup>
  );
}

export function CampusGroup({ filters, counts, options, onChange, total }) {
  const labelOf = (k) => campusLabel(k, options);
  return (
    <FilterGroup heading={t.filters.campusHeading} group="campuses" summary={orSummary(filters.campuses, labelOf, total, t.filters.campusAny)} selected={filters.campuses.length > 0}>
      {options.campuses.map((c) => (
        <CheckRow
          key={c.key}
          checked={filters.campuses.includes(c.key)}
          onToggle={() => onChange({ ...filters, campuses: toggle(filters.campuses, c.key) })}
          label={labelOf(c.key)}
          count={counts.campuses[c.key] ?? { n: 0 }}
          target={['campuses', c.key]}
        />
      ))}
    </FilterGroup>
  );
}

export function UnitsGroup({ filters, counts, onChange, total }) {
  const labelOf = (k) => unitsLabel([k]);
  return (
    <FilterGroup
      heading={t.filters.unitsHeading}
      group="units"
      summary={orSummary(filters.units, labelOf, total, t.filters.unitsAny, filters.units.length ? unitsLabel(filters.units) : null)}
      selected={filters.units.length > 0}
    >
      <p className="filter-group__intro">{t.filters.unitsIntro}</p>
      {UNIT_BUCKETS.map((b) => (
        <CheckRow
          key={b.key}
          checked={filters.units.includes(b.key)}
          onToggle={() => onChange({ ...filters, units: toggle(filters.units, b.key) })}
          label={labelOf(b.key)}
          count={counts.units[b.key]}
        />
      ))}
    </FilterGroup>
  );
}

export function MoreGroup({ filters, counts, onChange }) {
  const on = [
    filters.zeroCost && t.filters.zeroCost,
    filters.spanish && t.filters.spanish,
    !filters.noncredit && t.filters.chips.noNoncredit,
  ].filter(Boolean);
  return (
    <FilterGroup heading={t.filters.moreHeading} group="more" defaultOpen summary={on.join(', ') || null} selected={on.length > 0}>
      <CheckRow
        checked={filters.zeroCost}
        onToggle={() => onChange({ ...filters, zeroCost: !filters.zeroCost })}
        label={t.filters.zeroCost}
        count={counts.zeroCost}
        target={['more', 'zeroCost']}
      />
      <CheckRow
        checked={filters.spanish}
        onToggle={() => onChange({ ...filters, spanish: !filters.spanish })}
        label={t.filters.spanish}
        count={counts.spanish}
        target={['more', 'spanish']}
      />
      <CheckRow
        checked={filters.noncredit}
        onToggle={() => onChange({ ...filters, noncredit: !filters.noncredit })}
        label={<Label {...t.filters.noncredit} />}
        count={counts.noncredit}
        target={['more', 'noncredit']}
      />
    </FilterGroup>
  );
}

// All groups, in order. `total` = sections in the results (for "Selected: … · 131").
// highlight: the no-results suggestion to outline ({ group, option }), desktop panel only.
export default function FilterGroups({ highlight = null, ...props }) {
  return (
    <HighlightContext.Provider value={highlight}>
    <div className="filter-groups">
      <DayTimeGroup {...props} />
      <OpenSeatsRow {...props} />
      <FormatGroup {...props} />
      <GeGroup {...props} />
      <CampusGroup {...props} />
      <UnitsGroup {...props} />
      <MoreGroup {...props} />
    </div>
    </HighlightContext.Provider>
  );
}
