import { useEffect } from 'react';
import { t } from '../strings/index.js';
import { useAnnounce } from '../components/Announcer.jsx';
import { useTermData } from './TermData.jsx';
import { countTerm } from '../lib/data.js';

// Speaks the data load's progress and outcome through the one live region.
export function useLoadAnnouncements() {
  const announce = useAnnounce();
  const { status, term, termInfo } = useTermData();
  const termName = term?.termDescription ?? termInfo?.description;

  useEffect(() => {
    if (status === 'loading') announce(termName ? t.loading.term(termName) : t.loading.termsIndex, { delay: 300 });
    else if (status === 'error') announce(t.error.title);
    else if (status === 'ready') announce(t.loading.loaded(termName, t.results.counts(countTerm(term))));
    // termName changes alongside status; announce on status changes only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, term]);
}
