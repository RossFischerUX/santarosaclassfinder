import { Link } from 'react-router';
import { t } from '../strings/index.js';
import { useTermData } from '../data/TermData.jsx';
import { updateParts } from '../lib/freshness.js';
import { useNow } from '../lib/useNow.js';
import External from './ExternalLink.jsx';

export default function SiteFooter() {
  const { term } = useTermData();
  const now = useNow();
  const parts = term ? updateParts(term.fetchedAt, now, { locale: t.locale }) : null;

  return (
    <footer className="site-footer">
      <p>
        <strong>{t.footer.lead}</strong> {t.footer.notEndorsed} {t.footer.dataSource(parts)}
      </p>
      <nav aria-label={t.footer.navLabel}>
        <ul className="site-footer__links">
          <li><Link to="/about">{t.footer.about}</Link></li>
          <li><Link to="/feedback">{t.footer.feedback}</Link></li>
          <li><Link to="/privacy">{t.footer.privacy}</Link></li>
          <li><Link to="/accessibility">{t.footer.accessibility}</Link></li>
          <li><External href={t.links.bearCubHubRegister}>{t.footer.register}</External></li>
          <li><External href={t.links.scheduleOfClasses}>{t.footer.schedule}</External></li>
        </ul>
      </nav>
    </footer>
  );
}
