import { useLocation } from 'react-router';
import { t } from '../strings/index.js';

// Skip links to the landmarks a page has (design/README.md: search, results and shortlist).
// The results page has a search box and a results heading; other pages skip to main content.
// The shortlist link joins when the shortlist rail exists (build task 6/8).
function targetsFor(pathname) {
  if (pathname === '/') {
    return [
      { id: 'search-input', label: t.skip.search },
      { id: 'results', label: t.skip.results },
    ];
  }
  return [{ id: 'main', label: t.skip.main }];
}

export default function SkipLinks() {
  const { pathname } = useLocation();

  // Move focus ourselves rather than following the #hash, so the address and history stay clean
  // and focus lands even on targets that are not natively focusable (they carry tabIndex -1).
  const go = (e, id) => {
    const el = document.getElementById(id);
    if (!el) return;
    e.preventDefault();
    el.focus();
    el.scrollIntoView({ block: 'start' });
  };

  return (
    <div className="skip-links">
      {targetsFor(pathname).map(({ id, label }) => (
        <a key={id} className="skip-link" href={`#${id}`} onClick={(e) => go(e, id)}>{label}</a>
      ))}
    </div>
  );
}
