import { Link } from 'react-router';
import { t } from '../strings/index.js';
import { useTermData } from '../data/TermData.jsx';
import { ChevronDownIcon, HeartIcon } from './Icons.jsx';

export default function SiteHeader({ shortlistCount = 0 }) {
  const { index, termInfo, selectTerm } = useTermData();
  const terms = index?.terms ?? [];

  return (
    <header className="site-header">
      <Link to="/" className="site-header__brand" aria-label={t.header.homeLabel}>
        <span className="site-header__name">{t.siteName}</span>
        <span className="site-header__unofficial">{t.unofficialLine}</span>
      </Link>
      <div className="site-header__actions">
        {termInfo && terms.length > 1 && (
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
        {termInfo && terms.length < 2 && (
          // One open term: show it as text, not a control with a single choice.
          <span className="term-select term-select--static">
            <span className="visually-hidden">{t.header.termLabel}: </span>
            {termInfo.description}
          </span>
        )}
        <Link to="/shortlist" className="shortlist-link" aria-label={t.header.shortlistLabel(shortlistCount)}>
          <HeartIcon />
          <span className="shortlist-link__badge" aria-hidden="true">{shortlistCount}</span>
        </Link>
      </div>
    </header>
  );
}
