import { useEffect } from 'react';
import { t } from '../strings/index.js';

export function useDocumentTitle(page) {
  useEffect(() => {
    document.title = t.docTitle(page);
  }, [page]);
}
