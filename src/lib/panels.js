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
