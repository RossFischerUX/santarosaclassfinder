import { Link } from 'react-router';
import { t } from '../strings/index.js';

export function LoadingState({ termName }) {
  return (
    <div className="loading" role="status">
      <p className="loading__text">{termName ? t.loading.term(termName) : t.loading.termsIndex}</p>
      {[0, 1].map((i) => (
        <div className="skeleton-card" aria-hidden="true" key={i}>
          <div className="skeleton-line" style={{ width: '70%', height: 22 }} />
          <div className="skeleton-line" style={{ width: '90%' }} />
          <div className="skeleton-line" style={{ width: '60%' }} />
        </div>
      ))}
    </div>
  );
}

export function ErrorState({ error, onRetry }) {
  const noTerms = error?.kind === 'no-terms';
  return (
    <div className="error-state" role="alert">
      <h2 className="error-state__title">{t.error.title}</h2>
      <p className="error-state__body">{noTerms ? t.error.noTerms : t.error.body}</p>
      <div className="button-row">
        <button type="button" className="button button--primary" onClick={onRetry}>{t.error.retry}</button>
        <Link to="/shortlist" className="button button--secondary">{t.error.openShortlist}</Link>
      </div>
    </div>
  );
}
