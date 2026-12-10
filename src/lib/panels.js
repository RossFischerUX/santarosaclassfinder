// The desktop side panels (filter panel on the left, shortlist rail on the right): which are open.
// Spec "Layout by width" and design/README.md: from 1280 px both start open; from 900 to 1279 px the
// rail starts collapsed and only one panel is open at a time (opening one closes the other). The
// student's choice is remembered in this browser (localStorage; a layout preference, not student data).
//
// Stored: { filters: boolean, rail: boolean, last: 'filters' | 'rail' } or nothing (defaults).

export const PANELS_KEY = 'classfinder.panels';
const OTHER = { filters: 'rail', rail: 'filters' };

export const defaultPanels = (wide) => ({ filters: true, rail: wide, last: 'filters' });

// Anything unreadable is "nothing stored".
export function parsePanels(raw) {
  try {
    const x = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (!x || typeof x.filters !== 'boolean' || typeof x.rail !== 'boolean') return null;
    return { filters: x.filters, rail: x.rail, last: x.last === 'rail' ? 'rail' : 'filters' };
  } catch {
    return null;
  }
}

// What shows at this width. Below 1280 px, if both were left open (at a wider window), only the
// one opened last stays open.
export function effectivePanels(stored, wide) {
  const s = stored ?? defaultPanels(wide);
  if (wide || !(s.filters && s.rail)) return { filters: s.filters, rail: s.rail };
  return s.last === 'rail' ? { filters: false, rail: true } : { filters: true, rail: false };
}

// Open or close one panel; below 1280 px opening one closes the other. -> the new stored value.
export function setPanel(stored, wide, which, open) {
  const now = effectivePanels(stored, wide);
  const next = { ...now, [which]: open, last: open ? which : (stored?.last ?? 'filters') };
  if (open && !wide) next[OTHER[which]] = false;
  return next;
}

// Where the desktop save confirmation goes while the rail is collapsed (design/README.md: beside the
// shortlist tab, never over the results column). Measured in px from the live layout:
//   win: window width; main: { left, right } of the results column; filters: { left, width } of the
//   open filter panel, or null; tab: the collapsed edge tab's distance from the window's right edge; gap: space kept around the box.
// -> { side: 'right' | 'left', inset, width, covers } where inset is the distance from that window edge.
// 1. Beside the tab, in the space right of the results, when at least minWidth fits there.
// 2. Else over the bottom of the open filter panel (a column the student isn't using at that moment).
// 3. Else in the space left of the results.
// 4. Else (narrow desktop with both panels collapsed) nowhere is free: beside the tab, over the results'
//    edge (covers: true). The page keeps room for it at the bottom, and the next key or tap closes it.
export function confirmationPlace({ win, main, filters, tab, gap, maxWidth = 320, minWidth = 190 }) {
  const right = win - main.right - tab - 2 * gap;
  if (right >= minWidth) return { side: 'right', inset: tab + gap, width: Math.min(maxWidth, right), covers: false };
  if (filters) return { side: 'left', inset: filters.left, width: filters.width, covers: false };
  const left = main.left - 2 * gap;
  if (left >= minWidth) return { side: 'left', inset: gap, width: Math.min(maxWidth, left), covers: false };
  return { side: 'right', inset: tab + gap, width: Math.min(maxWidth, win - tab - 2 * gap), covers: true };
}
