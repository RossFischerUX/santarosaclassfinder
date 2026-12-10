import { t } from '../strings/index.js';
import { useTermData } from '../data/TermData.jsx';
import { countTerm } from '../lib/data.js';
import { ageParts, isStale } from '../lib/freshness.js';
import { useNow } from '../lib/useNow.js';
import { ErrorState, LoadingState } from '../components/LoadStates.jsx';
import StaleBanner from '../components/StaleBanner.jsx';
import { useDocumentTitle } from '../lib/useDocumentTitle.js';

export default function ResultsPage() {
  const { status, term, termInfo, error, retry } = useTermData();
  const now = useNow();
  useDocumentTitle(null);
  const termName = term?.termDescription ?? termInfo?.description;

  return (
    <>
      <h1 className="visually-hidden">{termName ? t.results.heading(termName) : t.siteName}</h1>
      {status === 'loading' && <LoadingState termName={termName} />}
      {status === 'error' && <ErrorState error={error} onRetry={retry} />}
      {status === 'ready' && (
        <>
          {isStale(term.fetchedAt, now) && <StaleBanner fetchedAt={term.fetchedAt} now={now} />}
          <p className="result-count" role="status">
            <strong>{t.results.counts(countTerm(term))}</strong>
            <br />
            <span className="result-count__fresh">{t.results.seatsAsOf(ageParts(term.fetchedAt, now))}</span>
          </p>
        </>
      )}
    </>
  );
}
