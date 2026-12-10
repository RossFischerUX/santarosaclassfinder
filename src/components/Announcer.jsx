import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

// The site's one polite live region (design/README.md "Announcements, focus and the confirmation").
// It is in the DOM from page load and starts empty; every status (load results, result counts,
// copies, later saves) goes through announce(). No other element on the site may be a live region.

const AnnouncerContext = createContext(null);

export function AnnouncerProvider({ children }) {
  const [message, setMessage] = useState('');
  const timers = useRef([]);

  const clearTimers = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };

  // announce(text) speaks now; announce(text, { delay }) waits, and a newer call cancels it, so a
  // burst of changes (typing) only reads the last result.
  const announce = useCallback((text, { delay = 0 } = {}) => {
    clearTimers();
    // Empty first, then set: a repeated identical message is still read.
    setMessage('');
    timers.current.push(setTimeout(() => setMessage(text), Math.max(delay, 50)));
  }, []);

  useEffect(() => clearTimers, []);

  const value = useMemo(() => ({ announce }), [announce]);
  return (
    <AnnouncerContext.Provider value={value}>
      {children}
      <div className="visually-hidden" aria-live="polite" aria-atomic="true" data-testid="announcer">
        {message}
      </div>
    </AnnouncerContext.Provider>
  );
}

export function useAnnounce() {
  const ctx = useContext(AnnouncerContext);
  if (!ctx) throw new Error('useAnnounce needs <AnnouncerProvider>');
  return ctx.announce;
}
