import { t } from '../strings/index.js';
import { ChevronDownIcon } from './Icons.jsx';

// Sort as a native select (design/README.md). '' is the default order: best match while
// searching, course number otherwise, so "Course number" only appears separately while searching.
export default function SortSelect({ value, searching, onChange }) {
  const w = t.sort.options;
  const options = searching
    ? [['', w.best], ['code', w.code], ['time', w.time], ['seats', w.seats]]
    : [['', w.code], ['time', w.time], ['seats', w.seats]];
  const current = !searching && value === 'code' ? '' : value;
  return (
    <label className="sort-select">
      <span className="visually-hidden">{t.sort.label}</span>
      <select value={current} onChange={(e) => onChange(e.target.value)}>
        {options.map(([v, label]) => (
          <option key={v} value={v}>{label}</option>
        ))}
      </select>
      <ChevronDownIcon />
    </label>
  );
}
