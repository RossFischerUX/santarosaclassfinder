import { useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { t } from '../../strings/index.js';
import { filterCounts } from '../../lib/filters.js';
import { HEADING_IDS, PANEL_IDS, useDesktop } from '../../data/Desktop.jsx';
import FilterGroups from '../FilterGroups.jsx';
import { FilterIcon } from '../Icons.jsx';
import EdgeTab from './EdgeTab.jsx';
import { useFitWindow } from '../../lib/useFitWindow.js';

// The desktop filter panel (900 px and up; desktop-results.png): every filter group, applied live
// (each change goes straight to the address and the results), with the counts rule explained in
// one line under "Filters". No Clear all here: it sits beside the applied-filter chips only.
// Rendered into the layout's slot before <main>. highlight: a hovered no-results suggestion.
export default function FilterPanel({ filters, hits, options, onChange, total, chipsCount, highlight }) {
  const { open, setOpen, filtersSlot } = useDesktop();
  const counts = useMemo(() => filterCounts(hits, filters), [hits, filters]);
  const asideRef = useRef(null);
  useFitWindow(asideRef);

  // Bring the outlined filter into view inside the panel (only the panel scrolls, not the page).
  useEffect(() => {
    const aside = asideRef.current;
    const el = highlight && aside?.querySelector('.is-suggested');
    if (!el) return;
    const a = aside.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    if (r.top < a.top + 16) aside.scrollTop += r.top - a.top - 24;
    else if (r.bottom > a.bottom - 16) aside.scrollTop += r.bottom - a.bottom + 24;
  }, [highlight]);

  if (!filtersSlot) return null;
  const isOpen = open.filters;

  return createPortal(
    <div className={`side side--filters${isOpen ? '' : ' is-collapsed'}`}>
      <EdgeTab
        which="filters"
        open={isOpen}
        onToggle={() => setOpen('filters', !isOpen)}
        tip={isOpen ? t.panels.hideFilters : t.panels.showFilters}
        label={isOpen ? t.panels.hideFilters : t.panels.showFiltersLabel(chipsCount)}
      >
        <FilterIcon size={22} />
        {chipsCount > 0 && <span className="edge-tab__count">{chipsCount}</span>}
      </EdgeTab>
      <div className="side__clip">
        <aside ref={asideRef} id={PANEL_IDS.filters} className="side__panel filter-panel" aria-labelledby={HEADING_IDS.filters}>
          <div className="side__head">
            <h2 className="side__title" id={HEADING_IDS.filters} tabIndex={-1}>{t.filters.title}</h2>
          </div>
          <FilterGroups filters={filters} counts={counts} options={options} onChange={onChange} total={total} highlight={highlight} />
        </aside>
      </div>
    </div>,
    filtersSlot,
  );
}
