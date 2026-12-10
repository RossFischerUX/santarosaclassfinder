import { useState } from 'react';
import { ChevronLeftIcon, ChevronRightIcon } from '../Icons.jsx';
import { PANEL_IDS, TAB_IDS } from '../../data/Desktop.jsx';

// The one control of a desktop side panel (design/README.md "Layout rules by width", revised after
// Ross's desktop review): a 44 px square button, a disclosure (aria-expanded, aria-controls).
// Open: just the arrow, in the panel header's inner corner (it points where the panel will go).
// Collapsed: just the panel's icon with its badges (children), at the window edge, level with where
// the header was. One element that rides with the panel's edge as it slides, so focus stays on it.
// The text label is gone, so a tooltip ("Hide filters", "Show shortlist") shows on hover and focus;
// Escape hides it (WCAG 1.4.13). The accessible name carries the counts.
export default function EdgeTab({ which, open, onToggle, tip, label, pulse = false, onPulseEnd, children }) {
  const [tipHidden, setTipHidden] = useState(false);
  // filters: open "<" (the panel goes left); rail: open ">".
  const Arrow = which === 'filters' ? ChevronLeftIcon : ChevronRightIcon;
  return (
    <button
      type="button"
      id={TAB_IDS[which]}
      className={`edge-tab edge-tab--${which}${open ? ' is-open' : ''}${pulse ? ' is-pulsing' : ''}${tipHidden ? ' tip-hidden' : ''}`}
      aria-expanded={open}
      aria-controls={PANEL_IDS[which]}
      aria-label={label}
      onClick={onToggle}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && !tipHidden) setTipHidden(true);
      }}
      onBlur={() => setTipHidden(false)}
      onMouseLeave={() => setTipHidden(false)}
      onAnimationEnd={onPulseEnd}
    >
      {open ? (
        <span className={`edge-tab__arrow points-${which === 'filters' ? 'left' : 'right'}`}>
          <Arrow size={20} />
        </span>
      ) : (
        <span className="edge-tab__icon">{children}</span>
      )}
      <span className="edge-tab__tip" aria-hidden="true">{tip}</span>
    </button>
  );
}
