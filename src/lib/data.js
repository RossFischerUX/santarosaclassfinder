// Loading class data at runtime. Pure functions plus a fetch wrapper, so they can be tested
// with node --test and a fake fetch.

export class DataError extends Error {
  constructor(kind, message, cause) {
    super(message, { cause });
    this.name = 'DataError';
    this.kind = kind; // 'network' | 'bad-data' | 'no-terms'
  }
}

export const DATA_BASE = '/data/';

async function getJson(fetchFn, url) {
  let res;
  try {
    res = await fetchFn(url, { cache: 'no-cache' });
  } catch (err) {
    throw new DataError('network', `Could not reach ${url}`, err);
  }
  if (!res.ok) throw new DataError('network', `${url} returned ${res.status}`);
  try {
    return await res.json();
  } catch (err) {
    throw new DataError('bad-data', `${url} is not valid JSON`, err);
  }
}

// Term codes sort by date (202670 = Fall 2026, 202730 = Spring 2027), so newest = highest code.
export function pickNewestTerm(terms) {
  if (!Array.isArray(terms) || terms.length === 0) return null;
  return terms.reduce((a, b) => (Number(b.code) > Number(a.code) ? b : a));
}

export function validateTermsIndex(index) {
  if (!index || !Array.isArray(index.terms)) throw new DataError('bad-data', 'terms.json has no terms list');
  if (index.terms.length === 0) throw new DataError('no-terms', 'No terms are open right now');
  for (const t of index.terms) {
    if (!/^\d{6}$/.test(String(t.code)) || !t.file || !t.description) {
      throw new DataError('bad-data', 'terms.json has a term without code, file or description');
    }
  }
  return index;
}

export function validateTerm(term) {
  if (!term || !Array.isArray(term.courses)) throw new DataError('bad-data', 'Term file has no courses list');
  if (Number.isNaN(Date.parse(term.fetchedAt))) throw new DataError('bad-data', 'Term file has no valid fetchedAt');
  return term;
}

// Counted from the loaded courses, not copied from terms.json, so the line always matches what is shown.
export function countTerm(term) {
  let sections = 0;
  for (const c of term.courses) sections += Array.isArray(c.sections) ? c.sections.length : 0;
  return { courses: term.courses.length, sections };
}

export async function loadTermsIndex(fetchFn = fetch, base = DATA_BASE) {
  return validateTermsIndex(await getJson(fetchFn, `${base}terms.json`));
}

export async function loadTerm(fetchFn, termInfo, base = DATA_BASE) {
  const term = validateTerm(await getJson(fetchFn, `${base}${termInfo.file}`));
  if (String(term.term) !== String(termInfo.code)) {
    throw new DataError('bad-data', `${termInfo.file} holds term ${term.term}, expected ${termInfo.code}`);
  }
  return term;
}
