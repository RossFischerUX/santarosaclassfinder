import { useLocation } from 'react-router';
import { t } from '../strings/index.js';
import { HEADING_IDS, TAB_IDS, useDesktop } from '../data/Desktop.jsx';

// Skip links to the landmarks a page has (design/README.md: search, results and shortlist).
// The results page has a search box and a results heading; other pages skip to main content.
// "Skip to shortlist" goes to the header's shortlist link under 900 px (the shortlist is its own
// page there) and to the rail on desktop (its heading, or its tab while collapsed). On the shortlist
// page itself it skips to the registration checklist.
function targetsFor(pathname, shortlistId) {
  if (pathname === '/') {
    return [
      { id: 'search-input', label: t.skip.search },
      { id: 'results', label: t.skip.results },
      { id: shortlistId, label: t.skip.shortlist },
    ];
  }
  if (pathname === '/shortlist') {
    return [
      { id: 'main', label: t.skip.main },
      { id: 'register', label: t.skip.register },
    ];
  }
  return [
    { id: 'main', label: t.skip.main },
    { id: shortlistId, label: t.skip.shortlist },
  ];
}

export default function SkipLinks() {
  const { pathname } = useLocation();
  const { railPage, open } = useDesktop();
  const shortlistId = railPage ? (open.rail ? HEADING_IDS.rail : TAB_IDS.rail) : 'shortlist-link';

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
      {targetsFor(pathname, shortlistId).map(({ id, label }) => (
        <a key={id} className="skip-link" href={`#${id}`} onClick={(e) => go(e, id)}>{label}</a>
      ))}
    </div>
  );
}
