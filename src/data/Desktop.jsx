import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { useLocation } from 'react-router';
import { PANELS_KEY, effectivePanels, parsePanels, setPanel } from '../lib/panels.js';

// The desktop layout (900 px and up; spec "Layout by width", design/README.md): the filter panel
// on the left (results page), the shortlist rail on the right (results and course pages), which
// of them are open, and the rail's hover/focus preview of a section.
//
// Three contexts so that hovering a row (preview changes) doesn't re-render every row:
//   useDesktop()      layout: desktop / wide / which panels are open / open or close one
//   usePreviewApi()   stable functions rows call (hover, focus, clear) + whether preview is on
//   usePreview()      the section being previewed (only the rail reads it)

export const DESKTOP_QUERY = '(min-width: 900px)';
export const WIDE_QUERY = '(min-width: 1280px)';
const HOVER_QUERY = '(hover: hover)';
const HOVER_DELAY = 150; // ms before a hovered row previews (design/README.md "Motion")
const LEAVE_GRACE = 120; // ms a preview outlasts the pointer leaving its row (the preview isn't interactive)
const RESIZE_SETTLE = 150; // ms without a resize before layout transitions come back

// While the window is being resized, the panels' widths (the rail grows with the window) and a panel
// that opens or closes on crossing 1280 px must follow at once, not slide: html.is-resizing turns
// layout transitions off (app.css) until resizing has stopped for a moment. Only a student opening
// or closing a panel animates.
function useResizeFlag() {
  useEffect(() => {
    const root = document.documentElement;
    let timer = null;
    const onResize = () => {
      root.classList.add('is-resizing');
      clearTimeout(timer);
      timer = setTimeout(() => root.classList.remove('is-resizing'), RESIZE_SETTLE);
    };
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      clearTimeout(timer);
      root.classList.remove('is-resizing');
    };
  }, []);
}

export function useMediaQuery(query) {
  return useSyncExternalStore(
    (fn) => {
      const mq = window.matchMedia?.(query);
      mq?.addEventListener('change', fn);
      return () => mq?.removeEventListener('change', fn);
    },
    () => window.matchMedia?.(query).matches ?? false,
    () => false,
  );
}

function readPanels() {
  try {
    return parsePanels(window.localStorage.getItem(PANELS_KEY));
  } catch {
    return null;
  }
}

function writePanels(value) {
  try {
    window.localStorage.setItem(PANELS_KEY, JSON.stringify(value));
  } catch {
    // Storage blocked: the choice lasts for this visit only.
  }
}

// Pages with the shortlist rail. The shortlist page is the big version of it; other pages have none.
const railPageOf = (pathname) => pathname === '/' || pathname.startsWith('/course/');

const DesktopContext = createContext(null);
const PreviewApiContext = createContext(null);
const PreviewContext = createContext(null);

export const PANEL_IDS = { filters: 'filters-panel', rail: 'shortlist-panel' };
export const HEADING_IDS = { filters: 'filters-panel-title', rail: 'shortlist-panel-title' };
export const TAB_IDS = { filters: 'filters-tab', rail: 'shortlist-tab' };

const focusSoon = (id) =>
  requestAnimationFrame(() => document.getElementById(id)?.focus({ preventScroll: true }));

export function DesktopProvider({ children }) {
  const desktop = useMediaQuery(DESKTOP_QUERY);
  const wide = useMediaQuery(WIDE_QUERY);
  const canHover = useMediaQuery(HOVER_QUERY);
  useResizeFlag();
  const { pathname } = useLocation();
  const railPage = desktop && railPageOf(pathname);
  const filtersPage = desktop && pathname === '/';

  const [stored, setStored] = useState(readPanels);
  const wideRef = useRef(wide);
  wideRef.current = wide;
  const open = effectivePanels(stored, wide);

  // Open or close a panel. Spec "Motion": focus moves to the panel heading on open and back to its
  // tab on close (design/README.md says focus stays on the tab; the spec wins, see build log).
  const setOpen = useCallback((which, value, { focus = true } = {}) => {
    setStored((s) => {
      const next = setPanel(s, wideRef.current, which, value);
      writePanels(next);
      return next;
    });
    if (focus) focusSoon(value ? HEADING_IDS[which] : TAB_IDS[which]);
  }, []);

  // A panel that closes (because the other opened) while focus is inside it sends focus to its tab.
  useEffect(() => {
    for (const which of ['filters', 'rail']) {
      if (open[which]) continue;
      const panel = document.getElementById(PANEL_IDS[which]);
      if (panel?.contains(document.activeElement)) document.getElementById(TAB_IDS[which])?.focus({ preventScroll: true });
    }
  }, [open.filters, open.rail]); // eslint-disable-line react-hooks/exhaustive-deps

  // Where the results page puts its filter panel (a slot before <main>, filled with a portal).
  const [filtersSlot, setFiltersSlot] = useState(null);

  // ---- Preview on the rail's week ----
  const [preview, setPreview] = useState(null);
  const timer = useRef(null);
  // What put the preview up: 'hover' (the pointer) or 'focus' (a heart). The pointer leaving a row
  // doesn't take down a preview that keyboard focus put up.
  const source = useRef(null);
  const previewOn = railPage && open.rail && canHover;
  const previewOnRef = useRef(previewOn);
  previewOnRef.current = previewOn;

  const previewApi = useMemo(() => {
    const cancel = () => clearTimeout(timer.current);
    return {
      // Hovering a row: after a short delay, so scanning down the list doesn't flicker.
      hover: (course, section) => {
        if (!previewOnRef.current) return;
        cancel();
        timer.current = setTimeout(() => {
          source.current = 'hover';
          setPreview({ course, section });
        }, HOVER_DELAY);
      },
      // The pointer left the row: the preview goes after a short grace, so moving straight onto the
      // next row swaps it without a blank flash (that row's hover cancels this).
      unhover: () => {
        cancel();
        if (source.current === 'focus') return;
        timer.current = setTimeout(() => setPreview(null), LEAVE_GRACE);
      },
      // Keyboard focus on a row's heart: at once. Focus leaving it clears at once.
      show: (course, section) => {
        if (!previewOnRef.current) return;
        cancel();
        source.current = 'focus';
        setPreview({ course, section });
      },
      clear: () => {
        cancel();
        source.current = null;
        setPreview(null);
      },
    };
  }, []);

  // Escape clears the preview; so does leaving the page or closing the rail.
  useEffect(() => {
    if (!preview) return undefined;
    const onKey = (e) => e.key === 'Escape' && previewApi.clear();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [preview, previewApi]);
  useEffect(() => previewApi.clear(), [pathname, previewOn, previewApi]);

  const value = useMemo(
    () => ({ desktop, wide, railPage, filtersPage, open, setOpen, filtersSlot, setFiltersSlot }),
    [desktop, wide, railPage, filtersPage, open.filters, open.rail, setOpen, filtersSlot], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const api = useMemo(() => ({ ...previewApi, enabled: previewOn }), [previewApi, previewOn]);

  return (
    <DesktopContext.Provider value={value}>
      <PreviewApiContext.Provider value={api}>
        <PreviewContext.Provider value={preview}>{children}</PreviewContext.Provider>
      </PreviewApiContext.Provider>
    </DesktopContext.Provider>
  );
}

export function useDesktop() {
  const ctx = useContext(DesktopContext);
  if (!ctx) throw new Error('useDesktop needs <DesktopProvider>');
  return ctx;
}

export const usePreviewApi = () => useContext(PreviewApiContext);
export const usePreview = () => useContext(PreviewContext);
