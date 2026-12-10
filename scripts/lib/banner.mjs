// Minimal client for Ellucian Banner 9 Student Registration Self-Service (public class search).
// No dependencies. Node 22+ (global fetch). Keeps its own cookie jar so each term
// gets its own server-side search session.

import { decodeEntities } from './text.mjs';

export const DEFAULT_BASE =
  'https://reg-prod.santarosajc.elluciancloud.com:8103/StudentRegistrationSsb/ssb/';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function createBannerClient({
  base = DEFAULT_BASE,
  fetchImpl = globalThis.fetch,
  delayMs = 400,
  retries = 3,
  userAgent = 'srjc-class-search (unofficial student project)',
  log = () => {},
} = {}) {
  const cookies = new Map();

  function storeCookies(res) {
    const list =
      typeof res.headers.getSetCookie === 'function'
        ? res.headers.getSetCookie()
        : [res.headers.get('set-cookie')].filter(Boolean);
    for (const c of list) {
      const [pair] = c.split(';');
      const i = pair.indexOf('=');
      if (i > 0) cookies.set(pair.slice(0, i).trim(), pair.slice(i + 1).trim());
    }
  }

  async function request(path, { method = 'GET', form } = {}) {
    const headers = { 'User-Agent': userAgent, Accept: 'application/json, text/html;q=0.9' };
    if (cookies.size) headers.Cookie = [...cookies].map(([k, v]) => `${k}=${v}`).join('; ');
    let body;
    if (form) {
      headers['Content-Type'] = 'application/x-www-form-urlencoded';
      body = new URLSearchParams(form).toString();
    }
    let lastErr;
    for (let attempt = 1; attempt <= retries; attempt++) {
      let res;
      try {
        res = await fetchImpl(base + path, { method, headers, body, redirect: 'manual' });
      } catch (err) {
        lastErr = err; // network trouble: worth a retry
        log(`  retry ${attempt}/${retries} after error: ${err.message}`);
        await sleep(delayMs * 4 * attempt);
        continue;
      }
      storeCookies(res);
      if (res.status >= 500 || res.status === 429) {
        lastErr = new Error(`HTTP ${res.status} for ${path}`); // server busy: worth a retry
        log(`  retry ${attempt}/${retries} after error: ${lastErr.message}`);
        await sleep(delayMs * 4 * attempt);
        continue;
      }
      // Any other error (404, 403…) won't fix itself, so stop right away.
      if (!res.ok && res.status !== 302) throw new Error(`HTTP ${res.status} for ${method} ${path}`);
      const text = await res.text();
      await sleep(delayMs);
      return text;
    }
    throw lastErr;
  }

  const json = async (path, opts) => JSON.parse(await request(path, opts));

  return {
    /** All terms Banner lists, newest first: [{code, description}] */
    async getTerms(max = 30) {
      return json(`classSearch/getTerms?searchTerm=&offset=1&max=${max}`);
    },

    /** Every section in a term, paged. Calls onPage(count, total) after each page. */
    async getSections(term, { pageSize = 100, onPage = () => {} } = {}) {
      let sid;
      // Open a fresh session the way a browser does, then clear any earlier search.
      const openSession = async () => {
        cookies.clear();
        sid = `srjc${Date.now()}`;
        await request('term/termSelection?mode=search');
        await request('classSearch/resetDataForm', { method: 'POST' });
        await request('term/search?mode=search', {
          method: 'POST',
          form: { term, studyPath: '', studyPathText: '', startDatepicker: '', endDatepicker: '', uniqueSessionId: sid },
        });
      };
      await openSession();
      const sections = [];
      let total = Infinity;
      let sessionRetries = 2; // for the whole term, so a broken search can't loop
      for (let offset = 0; offset < total; offset += pageSize) {
        const q = new URLSearchParams({
          txt_term: term,
          startDatepicker: '',
          endDatepicker: '',
          uniqueSessionId: sid,
          pageOffset: String(offset),
          pageMaxSize: String(pageSize),
          sortColumn: 'subjectDescription',
          sortDirection: 'asc',
        });
        const page = await json(`searchResults/searchResults?${q}`);
        if (!page.success) {
          // Banner sometimes drops a search session partway through a term. Start a new one and ask again.
          if (sessionRetries-- <= 0) throw new Error(`Search failed for term ${term} at offset ${offset}`);
          log(`  search session lost at offset ${offset}; opening a new one`);
          await sleep(delayMs * 10);
          await openSession();
          offset -= pageSize;
          continue;
        }
        total = page.totalCount;
        const rows = page.data ?? [];
        const wrong = rows.find((r) => r.term !== term);
        if (wrong) throw new Error(`Session returned term ${wrong.term}, expected ${term}`);
        sections.push(...rows);
        onPage(sections.length, total);
        if (rows.length === 0) break;
      }
      if (sections.length !== total) {
        throw new Error(`Expected ${total} sections for ${term}, got ${sections.length}`);
      }
      return sections;
    },

    /**
     * Course description and prerequisite text for one section (HTML stripped).
     * The description can end with notes for this one section, so the CRN is kept with it.
     */
    async getCourseDetails(term, crn) {
      const form = { term, courseReferenceNumber: crn };
      const [desc, prereq] = [
        await request('searchResults/getCourseDescription', { method: 'POST', form }),
        await request('searchResults/getSectionPrerequisites', { method: 'POST', form }),
      ];
      return { crn, description: htmlToText(desc), prerequisites: cleanPrereq(htmlToText(prereq)) };
    },
  };
}

export function htmlToText(html = '') {
  return html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|tr|li|h\d)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&[#a-z0-9]+;/gi, decodeEntities)
    .replace(/[ \t]+/g, ' ')
    .replace(/\s*\n\s*/g, '\n')
    .trim();
}

// Sentences Banner uses to say a course has no prerequisite.
const NO_PREREQ = [
  /No prerequisite information available\.?/i,
  /No prerequisite was defined for this course\.?(\s*Please contact the Registrars? Office\.?)?/i,
];

// Banner wraps prerequisite text in table headings; keep only the readable statement.
// null means "no prerequisite", so the site can show "None".
export function cleanPrereq(text = '') {
  let t = decodeEntities(text ?? '')
    .replace(/^Catalog Prerequisites\s*/i, '')
    .replace(/Degree Works Prerequisites\s*/i, '');
  for (const re of NO_PREREQ) t = t.replace(re, '');
  t = t.trim();
  return t || null;
}
