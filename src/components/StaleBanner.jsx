import { t } from '../strings/index.js';
import { updateParts } from '../lib/freshness.js';

export default function StaleBanner({ fetchedAt, now }) {
  return (
    <div className="stale-banner">
      <p className="stale-banner__title">{t.stale.title}</p>
      <p className="stale-banner__body">
        {t.stale.body(updateParts(fetchedAt, now, { locale: t.locale }))}{' '}
        <a href={t.links.bearCubHubRegister} rel="noopener">{t.stale.link}<span aria-hidden="true"> ↗</span></a>
      </p>
    </div>
  );
}
