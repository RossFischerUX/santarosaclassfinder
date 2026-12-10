import { useRef } from 'react';
import { t } from '../strings/index.js';
import { CloseIcon } from './Icons.jsx';

// Applied-filter chips above the results (results.png), each removable, plus Clear all. Focus after
// removing a chip goes to the next chip, else the search box; after Clear all, to the results
// heading (design/README.md "Announcements, focus and the confirmation"). The page announces the
// new count; nothing else is announced.
export default function AppliedFilters({ chips, filters, onChange, onClearAll }) {
  const buttons = useRef([]);
  if (!chips.length) return null;

  const remove = (i) => {
    const chip = chips[i];
    // onChange(filters, focus): focus runs once the new chips are on screen.
    onChange(chip.clear(filters), () => {
      const next = i < chips.length - 1 ? buttons.current[i] : null;
      (next ?? document.getElementById('search-input'))?.focus();
    });
  };

  return (
    <div className="applied-filters">
      <ul className="applied-filters__list" aria-label={t.filters.appliedLabel}>
        {chips.map((chip, i) => (
          <li key={chip.key}>
            <button type="button" className="filter-chip" ref={(el) => (buttons.current[i] = el)} onClick={() => remove(i)}>
              <span className="visually-hidden">{t.filters.removeChip}</span>
              {chip.label}
              <span className="filter-chip__x"><CloseIcon /></span>
            </button>
          </li>
        ))}
        <li>
          <button type="button" className="link-button applied-filters__clear" onClick={onClearAll}>
            {t.filters.clearAll}
          </button>
        </li>
      </ul>
    </div>
  );
}
