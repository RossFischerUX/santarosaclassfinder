// Vercel Web Analytics: page views and a few events, counted in aggregate. No cookies and nothing
// that identifies a student. The address goes without its query (what was typed in search) and
// its hash (a share link's CRNs): only the path is sent (spec: analytics must ignore the hash).
import { inject, track as vercelTrack } from '@vercel/analytics';

export function pathOnly(url) {
  try {
    const u = new URL(url);
    return `${u.origin}${u.pathname}`;
  } catch {
    return url;
  }
}

export function startAnalytics() {
  inject({ beforeSend: (event) => ({ ...event, url: pathOnly(event.url) }) });
}

// "CRN copied": where (a section row, the register checklist) and the course code, never the CRN
// with anything about who copied it. Custom events show up on Vercel's paid plans only.
export function trackCrnCopy(where, code) {
  try {
    vercelTrack('CRN copied', { where, course: code ?? '' });
  } catch {
    // Analytics never gets in the way of copying.
  }
}

// "Searched": once per visit (per page load), the first time someone types a topic, changes a filter
// or changes the sort, so a visit that never leaves the results page still shows whether the search was
// used. `how` says which came first: search, filter or sort. Never what was typed or which filter.
// A shared link that opens with a search doesn't count: only a change made on the page does.
export function onceTracker(send) {
  let sent = false;
  return (how) => {
    if (sent) return;
    sent = true;
    try {
      send(how);
    } catch {
      // Analytics never gets in the way of searching.
    }
  };
}

export const trackSearch = onceTracker((how) => vercelTrack('Searched', { how }));
