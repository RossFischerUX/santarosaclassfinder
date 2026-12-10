import { Link } from 'react-router';
import { t } from '../strings/index.js';
import { useDocumentTitle } from '../lib/useDocumentTitle.js';

export default function PlaceholderPage({ title, body = t.pages.comingSoon }) {
  useDocumentTitle(title);
  return (
    <div className="placeholder">
      <h1 className="placeholder__title">{title}</h1>
      <p>{body}</p>
      <p><Link to="/">{t.pages.backToClasses}</Link></p>
    </div>
  );
}
