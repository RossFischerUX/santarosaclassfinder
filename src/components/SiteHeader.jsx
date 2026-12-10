import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { t } from '../strings/index.js';
import { useTermData } from '../data/TermData.jsx';
import { useShortlist } from '../data/Shortlist.jsx';
import { ChevronDownIcon, HeartIcon } from './Icons.jsx';
import SaveConfirmation from './SaveConfirmation.jsx';
import { PANEL_IDS, useDesktop } from '../data/Desktop.jsx';

export default function SiteHeader() {
  const { index, termInfo, selectTerm } = useTermData();
  const { count } = useShortlist();
  const { railPage, openRail } = useDesktop();
  const terms = index?.terms ?? [];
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
    <header className="site-header">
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
        {railPage ? (
          // Desktop pages with the rail: the heart opens the rail, or moves focus to it.
          <button
            type="button"
            id="shortlist-link"
            className="shortlist-link"
            aria-label={t.header.shortlistPanelLabel(count)}
            aria-controls={PANEL_IDS.rail}
            onClick={openRail}
          >
            {heart}
          </button>
        ) : (
          <Link to="/shortlist" id="shortlist-link" className="shortlist-link" aria-label={t.header.shortlistLabel(count)}>
            {heart}
          </Link>
        )}
        {/* On desktop pages with the rail, the confirmation sits beside the rail's tab instead. */}
        {!railPage && <SaveConfirmation />}
      </div>
    </header>
  );
}
