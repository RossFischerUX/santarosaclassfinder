import { useState } from 'react';
import { ChevronLeftIcon, ChevronRightIcon } from '../Icons.jsx';
import { PANEL_IDS, TAB_IDS } from '../../data/Desktop.jsx';

// The one control of a desktop side panel: a tab on the panel's inner edge (design/README.md
// "Layout rules by width"). A disclosure button (aria-expanded, aria-controls). Its arrow points
// where the panel will go; collapsed, the tab sits at the window edge, its arrow flips and it shows
// the panel's count (children). A tooltip ("Hide filters", "Show shortlist") shows on hover and
// focus; Escape hides it (WCAG 1.4.13). The label carries the count for screen readers.
export default function EdgeTab({ which, open, onToggle, tip, label, pulse = false, onPulseEnd, children }) {
  const [tipHidden, setTipHidden] = useState(false);
  // filters: open "<" (panel goes left), collapsed ">"; rail: the mirror.
  const pointsLeft = which === 'filters' ? open : !open;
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
      <span className={`edge-tab__arrow${pointsLeft ? ' points-left' : ' points-right'}`}>
        {pointsLeft ? <ChevronLeftIcon size={18} /> : <ChevronRightIcon size={18} />}
      </span>
      {!open && children}
      <span className="edge-tab__tip" aria-hidden="true">{tip}</span>
    </button>
  );
}
