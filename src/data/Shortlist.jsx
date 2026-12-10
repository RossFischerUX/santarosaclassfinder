import { createContext, useCallback, useContext, useMemo, useState, useSyncExternalStore } from 'react';
import { t } from '../strings/index.js';
import { formatDays, formatTimeRange } from '../lib/format.js';
import {
  STORAGE_KEY, addItems, conflictMap, crnsOf, emptyStore, findConflicts, itemsFor, makeItem, minutesToHhmm,
  overlapsBetween, parseStore, refreshSnapshots, removalGroup, removeWithUndo, restoreItems, saveGroup, sectionChange,
  shortlistCount, wouldOverlap,
} from '../lib/shortlist.js';
import { useAnnounce } from '../components/Announcer.jsx';
import { useTermData } from './TermData.jsx';

// The shortlist, saved in this browser only (localStorage), one list per term. Nothing is sent
// anywhere. Every page and (in task 8) the desktop rail read it through useShortlist().

// ---------- Browser storage as an external store ----------

const listeners = new Set();
let cache = { raw: undefined, store: emptyStore() };
let memoryFallback = null; // when localStorage is blocked (some private modes), keep the list for this visit

function readRaw() {
  // A write that failed (storage full or read-only) lives here for this visit; it is newer than storage.
  if (memoryFallback !== null) return memoryFallback;
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function getStore() {
  const raw = readRaw();
  if (raw !== cache.raw) cache = { raw, store: raw ? parseStore(raw) : emptyStore() };
  return cache.store;
}

function writeStore(store) {
  const raw = JSON.stringify(store);
  try {
    window.localStorage.setItem(STORAGE_KEY, raw);
  } catch {
    memoryFallback = raw;
  }
  listeners.forEach((fn) => fn());
}

function subscribe(fn) {
  listeners.add(fn);
  // Another tab changed the list: follow it.
  const onStorage = (e) => e.key === STORAGE_KEY && fn();
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(fn);
    window.removeEventListener('storage', onStorage);
  };
}

const serverStore = emptyStore();

// ---------- Provider ----------

const ShortlistContext = createContext(null);

// "Tue & Thu, 6:00–6:50 PM" for the phone confirmation's second line.
const overlapShort = (o) => `${formatDays(o.days)}, ${formatTimeRange(minutesToHhmm(o.start), minutesToHhmm(o.end))}`;

export function ShortlistProvider({ children }) {
  const store = useSyncExternalStore(subscribe, getStore, () => serverStore);
  const { term: termData, termInfo, index, status } = useTermData();
  const announce = useAnnounce();
  const [confirmation, setConfirmation] = useState(null);

  // When even the list of terms can't load (offline), show the newest term saved in this browser.
  const storedNewest = Object.keys(store.terms).sort().pop() ?? null;
  const termCode = termInfo?.code ?? (status === 'error' ? storedNewest : null);
  const items = useMemo(() => (termCode ? itemsFor(store, termCode) : []), [store, termCode]);
  const liveData = termData && String(termData.term) === String(termCode) ? termData : null;

  const sectionsByCrn = useMemo(() => {
    const map = new Map();
    if (liveData) for (const c of liveData.courses) for (const s of c.sections) map.set(s.crn, { course: c, section: s });
    return map;
  }, [liveData]);

  // Each saved item with today's data when it's loaded (else the saved copy).
  const entries = useMemo(
    () =>
      items.map((item) => {
        const now = sectionsByCrn.get(item.crn);
        const cancelled = !!liveData && !now;
        return {
          crn: item.crn,
          code: item.code,
          title: now?.course.title ?? item.title,
          course: now?.course ?? null,
          section: now?.section ?? item.snap,
          live: !!now,
          cancelled,
          change: liveData ? sectionChange(item.snap, now?.section) : null,
          item,
        };
      }),
    [items, sectionsByCrn, liveData],
  );
  const active = useMemo(() => entries.filter((e) => !e.cancelled), [entries]);
  const conflicts = useMemo(() => findConflicts(active), [active]);
  const conflictsByCrn = useMemo(() => conflictMap(conflicts), [conflicts]);
  const savedSet = useMemo(() => new Set(crnsOf(items)), [items]);
  // The one count shown everywhere (src/lib/shortlist.js shortlistCount).
  const live = liveData ? sectionsByCrn : null;
  const countOf = useCallback((list) => shortlistCount(list, live), [live]);
  const count = countOf(items);

  // Lists saved for other open terms (the "different term" notice).
  const otherTerms = useMemo(
    () =>
      (index?.terms ?? [])
        .filter((x) => x.code !== termCode && itemsFor(store, x.code).length)
        .map((x) => ({ code: x.code, name: x.description, count: itemsFor(store, x.code).length })),
    [index, store, termCode],
  );

  const isSaved = useCallback((crn) => savedSet.has(crn), [savedSet]);

  const save = useCallback(
    (course, section) => {
      if (!termCode) return;
      const group = saveGroup(course.sections, section);
      const sections = group.crns.map((crn) => course.sections.find((s) => s.crn === crn)).filter(Boolean);
      const next = addItems(getStore(), termCode, sections.map((s) => makeItem(course, s)));
      writeStore(next);
      const count = countOf(itemsFor(next, termCode));
      // Overlaps with what was already saved (not the new lecture/lab with each other).
      const before = active.filter((e) => !group.crns.includes(e.crn));
      const hits = [];
      const days = new Set();
      let first = null;
      // Only what this tap added (a lecture saved earlier with another lab isn't news).
      for (const s of sections.filter((x) => !savedSet.has(x.crn))) {
        const w = wouldOverlap(s, before);
        if (!w) continue;
        w.others.forEach((o) => !hits.includes(o.code) && hits.push(o.code));
        w.days.forEach((d) => days.add(d));
        first ??= overlapsBetween(s, w.others[0].section)[0];
      }
      const overlap = hits.length ? { codes: hits, days: formatDays([...days]), short: overlapShort(first) } : null;
      setConfirmation({ key: Date.now(), count, overlap });
      announce(t.shortlist.announceSaved(course.id, overlap, count));
    },
    [termCode, active, announce, savedSet, countOf],
  );

  // Removes crn and whatever is linked to it. Returns { removed, codes } for Undo.
  const remove = useCallback(
    (crn, { announceIt = true } = {}) => {
      if (!termCode) return { removed: [], codes: [] };
      const current = getStore();
      const crns = removalGroup(itemsFor(current, termCode), crn);
      const { store: next, removed } = removeWithUndo(current, termCode, crns);
      writeStore(next);
      const codes = [...new Set(removed.map((r) => r.item.code))];
      if (announceIt) announce(t.shortlist.announceRemoved(codes, countOf(itemsFor(next, termCode))));
      setConfirmation(null);
      return { removed, codes };
    },
    [termCode, announce, countOf],
  );

  const restore = useCallback(
    (removed) => {
      if (!termCode || !removed?.length) return;
      const next = restoreItems(getStore(), termCode, removed);
      writeStore(next);
      announce(t.shortlist.announceRestored([...new Set(removed.map((r) => r.item.code))], countOf(itemsFor(next, termCode))));
    },
    [termCode, announce, countOf],
  );

  const toggle = useCallback(
    (course, section) => (savedSet.has(section.crn) ? remove(section.crn) : save(course, section)),
    [savedSet, remove, save],
  );

  // A shared link's sections join this browser's list. Returns how many were new.
  const addShared = useCallback(
    (crns) => {
      if (!termCode) return 0;
      const found = crns.map((c) => sectionsByCrn.get(c)).filter(Boolean);
      const before = itemsFor(getStore(), termCode).length;
      const next = addItems(getStore(), termCode, found.map(({ course, section }) => makeItem(course, section)));
      writeStore(next);
      const added = itemsFor(next, termCode).length - before;
      announce(t.shortlist.addedShared(added, countOf(itemsFor(next, termCode))));
      return added;
    },
    [termCode, sectionsByCrn, announce, countOf],
  );

  const acknowledgeChanges = useCallback(() => {
    if (!termCode) return;
    const now = new Map([...sectionsByCrn].map(([crn, x]) => [crn, x.section]));
    writeStore(refreshSnapshots(getStore(), termCode, now));
  }, [termCode, sectionsByCrn]);

  const dismissConfirmation = useCallback(() => setConfirmation(null), []);

  const value = useMemo(
    () => ({
      termCode, items, entries, active, conflicts, conflictsByCrn, otherTerms, count, liveData, sectionsByCrn,
      isSaved, save, remove, restore, toggle, addShared, acknowledgeChanges, confirmation, dismissConfirmation,
    }),
    [termCode, items, entries, active, conflicts, conflictsByCrn, otherTerms, count, liveData, sectionsByCrn, isSaved, save, remove,
      restore, toggle, addShared, acknowledgeChanges, confirmation, dismissConfirmation],
  );
  return <ShortlistContext.Provider value={value}>{children}</ShortlistContext.Provider>;
}

export function useShortlist() {
  const ctx = useContext(ShortlistContext);
  if (!ctx) throw new Error('useShortlist needs <ShortlistProvider>');
  return ctx;
}

// The conflict line for a section row in results or on course detail, or null:
// saved: "Time conflict with MATH 25 (saved)"; unsaved: "Would overlap ENGL C1000 and MATH 25 (saved) on Tue".
export function useConflictLine(section) {
  const { isSaved, conflictsByCrn, active } = useShortlist();
  return useMemo(() => {
    if (isSaved(section.crn)) {
      const others = conflictsByCrn.get(section.crn);
      return others?.length ? t.section.conflictSaved(others.map((o) => o.code)) : null;
    }
    const w = wouldOverlap(section, active);
    return w ? t.section.wouldOverlap([...new Set(w.others.map((o) => o.code))], formatDays(w.days)) : null;
  }, [section, isSaved, conflictsByCrn, active]);
}
