import { createContext, useCallback, useContext, useEffect, useReducer } from 'react';
import { DataError, loadTerm, loadTermsIndex, pickNewestTerm } from '../lib/data.js';

const TermDataContext = createContext(null);

const initial = { status: 'loading', index: null, termInfo: null, term: null, error: null };

function reducer(state, action) {
  switch (action.type) {
    case 'loading-index':
      return { ...state, status: 'loading', error: null };
    case 'loading-term':
      return { ...state, status: 'loading', error: null, index: action.index, termInfo: action.termInfo, term: null };
    case 'ready':
      return { ...state, status: 'ready', term: action.term };
    case 'error':
      return { ...state, status: 'error', error: action.error };
    default:
      return state;
  }
}

export function TermDataProvider({ children, fetchFn = (...a) => fetch(...a) }) {
  const [state, dispatch] = useReducer(reducer, initial);

  const load = useCallback(
    async (code, signal) => {
      try {
        let index = state.index;
        if (!index) {
          dispatch({ type: 'loading-index' });
          index = await loadTermsIndex(fetchFn);
        }
        if (signal?.aborted) return;
        const termInfo = (code && index.terms.find((x) => x.code === code)) || pickNewestTerm(index.terms);
        dispatch({ type: 'loading-term', index, termInfo });
        const term = await loadTerm(fetchFn, termInfo);
        if (!signal?.aborted) dispatch({ type: 'ready', term });
      } catch (error) {
        if (!signal?.aborted) {
          dispatch({ type: 'error', error: error instanceof DataError ? error : new DataError('network', String(error)) });
        }
      }
    },
    // state.index is read once per call; retries reuse a loaded index.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [fetchFn, state.index],
  );

  useEffect(() => {
    const ctrl = new AbortController();
    load(null, ctrl.signal);
    return () => ctrl.abort();
    // Load once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const value = {
    ...state,
    retry: () => load(state.termInfo?.code ?? null),
    selectTerm: (code) => load(code),
  };
  return <TermDataContext.Provider value={value}>{children}</TermDataContext.Provider>;
}

export function useTermData() {
  const ctx = useContext(TermDataContext);
  if (!ctx) throw new Error('useTermData needs <TermDataProvider>');
  return ctx;
}
