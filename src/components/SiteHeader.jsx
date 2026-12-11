import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { t } from '../strings/index.js';
import { useTermData } from '../data/TermData.jsx';
import { useShortlist } from '../data/Shortlist.jsx';
import { ChevronDownIcon, HeartIcon } from './Icons.jsx';
import SaveConfirmation from './SaveConfirmation.jsx';
import { DESKTOP_QUERY, useDesktop } from '../data/Desktop.jsx';

// Below desktop the header is the way to the schedule page, so it stays in reach: it sticks to the top,
// slides away while you scroll down and comes back as soon as you scroll up (or tab into it, or save a
// section, so the count is seen). It publishes its visible height as --header-offset on <html>, which
// the sticky search band sits under. It slides by its sticky `top`, never a transform: a transform
// would make the header the box that the fixed save confirmation inside it is placed in.
const SCROLL_SLACK = 6; // px of movement before the header reacts, so a tremble doesn't toggle it
function useRevealOnScrollUp(ref, count) {
  const hiddenRef = useRef(false);
  const showRef = useRef(() => {});
  useEffect(() => {
    const el = ref.current;
    const root = document.documentElement;
    const wide = window.matchMedia(DESKTOP_QUERY);
    let lastY = window.scrollY;
    let frame = 0;
    const apply = (hidden) => {
      hiddenRef.current = hidden;
      el.classList.toggle('is-tucked', hidden);
      root.style.setProperty('--header-height', `${el.offsetHeight}px`);
      // Scroll padding always leaves room for the header, tucked or not: a focus scroll upward brings
      // it back, and it must not land on what was just focused (WCAG 2.4.11).
      root.style.setProperty('--header-pad', wide.matches ? '0px' : `${el.offsetHeight}px`);
      root.style.setProperty('--header-offset', hidden || wide.matches ? '0px' : `${el.offsetHeight}px`);
    };
    const show = () => apply(false);
    showRef.current = show;
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const y = window.scrollY;
        const dy = y - lastY;
        if (wide.matches || y <= el.offsetHeight) { if (hiddenRef.current) apply(false); lastY = y; return; }
        if (Math.abs(dy) < SCROLL_SLACK) return;
        if (dy > 0 !== hiddenRef.current) apply(dy > 0);
        lastY = y;
      });
    };
    const onResize = () => apply(wide.matches ? false : hiddenRef.current);
    const ro = new ResizeObserver(onResize);
    ro.observe(el);
    window.addEventListener('scroll', onScroll, { passive: true });
    wide.addEventListener('change', onResize);
    el.addEventListener('focusin', show);
    apply(false);
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      window.removeEventListener('scroll', onScroll);
      wide.removeEventListener('change', onResize);
      el.removeEventListener('focusin', show);
      root.style.removeProperty('--header-offset');
      root.style.removeProperty('--header-height');
      root.style.removeProperty('--header-pad');
    };
  }, [ref]);
  // A new save brings the header back so the count's change is seen.
  const lastCount = useRef(count);
  useEffect(() => {
    if (count > lastCount.current) showRef.current();
    lastCount.current = count;
  }, [count]);
}

export default function SiteHeader() {
  const { index, termInfo, selectTerm } = useTermData();
  const { count } = useShortlist();
  const { railPage } = useDesktop();
  const terms = index?.terms ?? [];
  const headerRef = useRef(null);
  useRevealOnScrollUp(headerRef, count);
  // The count badge pops when a section is added (none with reduced motion).
  const [pop, setPop] = useState(false);
  const last = useRef(count);
  useEffect(() => {
    if (count > last.current) setPop(true);
    last.current = count;
  }, [count]);

  const heart = (
    <>
      <HeartIcon />
      <span className={`shortlist-link__badge${pop ? ' is-popping' : ''}`} aria-hidden="true" onAnimationEnd={() => setPop(false)}>
        {count}
      </span>
    </>
  );

  return (
    <header className="site-header" ref={headerRef}>
      <Link to="/" className="site-header__brand">
        {/* The mark (design/brand): decorative, the words are the name. */}
        <img className="site-header__mark" src="/mark-white.svg" alt="" width="32" height="32" />
        <span className="site-header__words">
          <span className="site-header__name">{t.siteName}</span>
          <span className="visually-hidden">, </span>
          <span className="site-header__unofficial">{t.unofficialLine}</span>
          <span className="visually-hidden">{t.header.homeSuffix}</span>
        </span>
      </Link>
      <div className="site-header__actions">
        {termInfo && (
          // Always a native select, even with one open term, so the control looks and works the
          // same every time a second term opens (design/README.md: term and sort are native selects).
          <label className="term-select">
            <span className="visually-hidden">{t.header.termLabel}</span>
            <select value={termInfo.code} onChange={(e) => selectTerm(e.target.value)}>
              {terms.map((term) => (
                <option key={term.code} value={term.code}>{term.description}</option>
              ))}
            </select>
            <ChevronDownIcon />
          </label>
        )}
        {/* Desktop pages with the rail: no heart here; the rail (or its tab) shows the shortlist and count. */}
        {!railPage && (
          <Link to="/schedule" id="shortlist-link" className="shortlist-link" aria-label={t.header.shortlistLabel(count)}>
            {heart}
          </Link>
        )}
        {/* On desktop pages with the rail, the confirmation sits beside the rail's tab instead. */}
        {!railPage && <SaveConfirmation />}
      </div>
    </header>
  );
}
