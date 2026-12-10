import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { t } from '../strings/index.js';
import { useShortlist } from '../data/Shortlist.jsx';
import { PANEL_IDS, TAB_IDS } from '../data/Desktop.jsx';
import { confirmationPlace } from '../lib/panels.js';

// "Saved. 4 sections in your shortlist." (or the overlap) with a View link, after tapping a heart
// (spec "Saving on phones"). It stays until the next tap, scroll or key press, never on a timer,
// and never takes focus. Screen readers hear it through the one live region (Shortlist.jsx), so this
// box is not a live region itself. It sits in the DOM right after the header's shortlist link, and
// the page keeps room for it at the bottom while it shows.
// onShow (desktop, rail collapsed): it comes right after the rail's tab in the DOM, its button opens the
// rail instead of linking to the shortlist page, and it is placed where it won't cover the results
// (beside the tab when there's room, else over the open filter panel's bottom; lib/panels.js).
export default function SaveConfirmation({ onShow }) {
  const { confirmation, dismissConfirmation } = useShortlist();
  const [leaving, setLeaving] = useState(false);
  const boxRef = useRef(null);
  const { pathname } = useLocation();

  useEffect(() => setLeaving(false), [confirmation]);
  // The fade-out ends it; if the animation never runs (a hidden tab), end it anyway.
  useEffect(() => {
    if (!leaving) return undefined;
    const timer = setTimeout(dismissConfirmation, 300);
    return () => clearTimeout(timer);
  }, [leaving, dismissConfirmation]);
  useEffect(() => dismissConfirmation(), [pathname, dismissConfirmation]);

  // Desktop: measure the layout and place the box so it stays off the results column.
  const [place, setPlace] = useState(null);
  useLayoutEffect(() => {
    if (!onShow || !confirmation) return undefined;
    const measure = () => {
      const main = document.getElementById('main')?.getBoundingClientRect();
      const panel = document.getElementById(PANEL_IDS.filters);
      const filters = panel && panel.closest('.side:not(.is-collapsed)') ? panel.getBoundingClientRect() : null;
      const win = document.documentElement.clientWidth;
      // The collapsed tab is a small square at the top of the window edge and the box sits at the
      // bottom, so the box only keeps clear of the tab's edge offset (lined up under it), not its width.
      const tabRect = document.getElementById(TAB_IDS.rail)?.getBoundingClientRect();
      const tab = tabRect ? Math.max(0, win - tabRect.right) : 12;
      if (!main) return;
      setPlace(confirmationPlace({ win, main, filters, tab, gap: 16 }));
    };
    measure();
    // The results column moves while a panel slides; follow it (and window resizes).
    const ro = new ResizeObserver(measure);
    const main = document.getElementById('main');
    if (main) ro.observe(main);
    window.addEventListener('resize', measure);
    window.addEventListener('transitionend', measure, true);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
      window.removeEventListener('transitionend', measure, true);
    };
  }, [onShow, confirmation]);

  useEffect(() => {
    if (!confirmation) return undefined;
    document.documentElement.classList.add('has-save-confirmation');
    const leave = () => setLeaving(true);
    const inside = (el) => boxRef.current?.contains(el);
    const onPointer = (e) => !inside(e.target) && leave();
    const onKey = (e) => {
      if (e.key === 'Escape' || !inside(document.activeElement)) leave();
    };
    // Listen from the next tick, so the tap that saved doesn't close it straight away.
    const timer = setTimeout(() => {
      window.addEventListener('pointerdown', onPointer, true);
      window.addEventListener('scroll', leave, { passive: true });
      window.addEventListener('keydown', onKey, true);
    }, 0);
    return () => {
      clearTimeout(timer);
      document.documentElement.classList.remove('has-save-confirmation');
      window.removeEventListener('pointerdown', onPointer, true);
      window.removeEventListener('scroll', leave);
      window.removeEventListener('keydown', onKey, true);
    };
  }, [confirmation]);

  if (!confirmation) return null;
  const { overlap, count } = confirmation;

  return (
    <div
      ref={boxRef}
      key={confirmation.key}
      style={onShow && place ? { [place.side]: `${place.inset}px`, width: `${place.width}px` } : undefined}
      className={`save-confirmation${onShow ? ' save-confirmation--rail' : ''}${overlap ? ' save-confirmation--overlap' : ''}${leaving ? ' is-leaving' : ''}${onShow && place?.width < 300 ? ' save-confirmation--narrow' : ''}`}
      onAnimationEnd={() => leaving && dismissConfirmation()}
    >
      <p className="save-confirmation__text">
        {overlap ? (
          <>
            <strong>{t.shortlist.savedOverlap(overlap.codes)}</strong>
            <br />
            {overlap.short}
          </>
        ) : (
          <>
            <strong>{t.shortlist.savedStrong}</strong> {t.shortlist.savedCount(count)}
          </>
        )}
      </p>
      {onShow ? (
        <button type="button" className="link-button save-confirmation__link" onClick={() => { dismissConfirmation(); onShow(); }}>
          {t.rail.showShortlist}
        </button>
      ) : (
        <Link to="/shortlist" className="save-confirmation__link" aria-label={t.shortlist.viewLabel}>
          {t.shortlist.view}
        </Link>
      )}
    </div>
  );
}
