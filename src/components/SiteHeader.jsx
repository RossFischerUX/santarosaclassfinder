import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { t } from '../strings/index.js';
import { useTermData } from '../data/TermData.jsx';
import { useShortlist } from '../data/Shortlist.jsx';
import { ChevronDownIcon, HeartIcon } from './Icons.jsx';
import SaveConfirmation from './SaveConfirmation.jsx';

export default function SiteHeader() {
  const { index, termInfo, selectTerm } = useTermData();
  const { count } = useShortlist();
  const terms = index?.terms ?? [];
  // The count badge pops when a section is added (none with reduced motion).
  const [pop, setPop] = useState(false);
  const last = useRef(count);
  useEffect(() => {
    if (count > last.current) setPop(true);
    last.current = count;
  }, [count]);

  return (
    <header className="site-header">
      <Link to="/" className="site-header__brand" aria-label={t.header.homeLabel}>
        <span className="site-header__name">{t.siteName}</span>
        <span className="site-header__unofficial">{t.unofficialLine}</span>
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
        <Link to="/shortlist" id="shortlist-link" className="shortlist-link" aria-label={t.header.shortlistLabel(count)}>
          <HeartIcon />
          <span
            className={`shortlist-link__badge${pop ? ' is-popping' : ''}`}
            aria-hidden="true"
            onAnimationEnd={() => setPop(false)}
          >
            {count}
          </span>
        </Link>
        <SaveConfirmation />
      </div>
    </header>
  );
}
