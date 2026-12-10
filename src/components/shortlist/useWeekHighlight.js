import { useCallback, useState } from 'react';
import { keyboardFocus } from '../../lib/focus.js';

// Which saved section the week grid rings (WeekGrid's highlight prop): the row under the pointer,
// else the row holding keyboard focus. Shared by the shortlist page's register checklist and the
// desktop rail. Hover and focus are kept apart so leaving a row with the pointer doesn't drop a
// highlight that focus still holds, and moving focus between two buttons in one row (Copy, heart)
// doesn't clear it for a frame (no flicker).
// rowProps(crn) -> handlers to spread on the row's element.
export function useWeekHighlight() {
  const [hovered, setHovered] = useState(null);
  const [focused, setFocused] = useState(null);
  const rowProps = useCallback(
    (crn) => ({
      onMouseEnter: () => setHovered(crn),
      onMouseLeave: () => setHovered((h) => (h === crn ? null : h)),
      // Keyboard focus only: clicking Copy or the heart also focuses it, and that must not pin the ring.
      onFocus: (e) => keyboardFocus(e) && setFocused(crn),
      onBlur: (e) => {
        if (e.currentTarget.contains(e.relatedTarget)) return;
        setFocused((f) => (f === crn ? null : f));
      },
    }),
    [],
  );
  return { highlight: hovered ?? focused, rowProps };
}
