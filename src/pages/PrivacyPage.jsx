import { Link } from 'react-router';
import { t } from '../strings/index.js';
import { useDocumentTitle } from '../lib/useDocumentTitle.js';

// Plain-language privacy (spec "Shortlist privacy").
export default function PrivacyPage() {
  useDocumentTitle(t.privacy.title);
  return (
    <div className="prose-page">
      <h1 className="prose-page__title">{t.privacy.title}</h1>
      <p className="prose-page__lead">{t.privacy.intro}</p>
      {t.privacy.sections.map((s) => (
        <section key={s.heading} className="prose-page__section">
          <h2>{s.heading}</h2>
          {s.body.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </section>
      ))}
      <p>
        <Link to="/shortlist">{t.error.openShortlist}</Link>
      </p>
    </div>
  );
}
