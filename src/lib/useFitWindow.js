import { useLayoutEffect } from 'react';

// Desktop side panels are as tall as the window once they stick, 16 px from the top. Before that
// (at the top of the page, under the header) they start lower, so their bottom, and the rail's
// "Open schedule" button, would sit below the window. This keeps --side-top on the panel at its
// real distance from the window's top, and app.css sizes the panel from it.
export function useFitWindow(ref) {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    let frame = 0;
    let last = -1;
    const measure = () => {
      frame = 0;
      const top = Math.max(0, Math.round(el.getBoundingClientRect().top));
      if (top !== last) {
        el.style.setProperty('--side-top', `${top}px`);
        last = top;
      }
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(measure); };
    measure();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      el.style.removeProperty('--side-top');
    };
  }, [ref]);
}
