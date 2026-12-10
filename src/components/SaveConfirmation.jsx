import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { t } from '../strings/index.js';
import { useShortlist } from '../data/Shortlist.jsx';

// "Saved. 4 sections in your shortlist." (or the overlap) with a View link, after tapping a heart
// (spec "Saving on phones"). It stays until the next tap, scroll or key press, never on a timer,
// and never takes focus. Screen readers hear it through the one live region (Shortlist.jsx), so this
// box is not a live region itself. It sits in the DOM right after the header's shortlist link, and
// the page keeps room for it at the bottom while it shows.
// onShow (desktop, rail collapsed): it sits beside the rail's tab, right after it in the DOM, and its
// button opens the rail instead of linking to the shortlist page.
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
      className={`save-confirmation${onShow ? ' save-confirmation--rail' : ''}${overlap ? ' save-confirmation--overlap' : ''}${leaving ? ' is-leaving' : ''}`}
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
