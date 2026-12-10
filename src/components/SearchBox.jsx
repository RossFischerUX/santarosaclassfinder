import { useRef } from 'react';
import { t } from '../strings/index.js';
import { useAnnounce } from './Announcer.jsx';
import { CloseIcon, SearchIcon } from './Icons.jsx';

// The search box (results.html, search.html): finished topics show as removable chips inside the
// box, followed by the text being typed. A comma or Enter turns the typed text into a chip.
// Backspace in an empty box removes the last chip. The parent owns the state (it lives in the URL).
// `after` sits beside the field in the same row (the Filters button).
export default function SearchBox({ topics, draft, onChange, after }) {
  const inputRef = useRef(null);
  const chipButtons = useRef([]);
  const announce = useAnnounce();

  const commit = (text) => {
    const parts = text.split(',');
    const last = parts.pop();
    const add = parts.map((p) => p.trim()).filter(Boolean);
    return { add, rest: last };
  };

  const onInput = (e) => {
    const value = e.target.value;
    if (value.includes(',')) {
      const { add, rest } = commit(value);
      onChange({ topics: [...topics, ...add], draft: rest.trimStart(), push: add.length > 0 });
    } else {
      onChange({ topics, draft: value });
    }
  };

  const onKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const text = draft.trim();
      if (text) onChange({ topics: [...topics, text], draft: '', push: true });
    } else if (e.key === 'Backspace' && draft === '' && topics.length > 0 && e.target.selectionStart === 0) {
      e.preventDefault();
      const removed = topics[topics.length - 1];
      onChange({ topics: topics.slice(0, -1), draft: '', push: true });
      announce(t.search.removedTopic(removed));
    }
  };

  const remove = (i) => {
    const removed = topics[i];
    const next = topics.filter((_, j) => j !== i);
    onChange({ topics: next, draft, push: true });
    announce(t.search.removedTopic(removed));
    // Focus goes to the next chip's button, else the search box (design/README.md).
    requestAnimationFrame(() => {
      const target = chipButtons.current[i] && i < next.length ? chipButtons.current[i] : inputRef.current;
      target?.focus();
    });
  };

  return (
    <div className="search-box">
      <form className="search-box__row" role="search" onSubmit={(e) => e.preventDefault()}>
        {/* Clicking the box's empty space puts the cursor in the field, like a plain input. */}
        <div className="search-box__field" onClick={(e) => e.target === e.currentTarget && inputRef.current?.focus()}>
          <SearchIcon />
          {topics.length > 0 && (
            <ul className="search-box__topics" aria-label={t.search.topicsLabel}>
              {topics.map((topic, i) => (
                <li key={`${topic}-${i}`} className="topic-chip">
                  <span>{topic}</span>
                  <button
                    type="button"
                    className="topic-chip__remove"
                    aria-label={t.search.removeTopic(topic)}
                    ref={(el) => (chipButtons.current[i] = el)}
                    onClick={() => remove(i)}
                  >
                    <CloseIcon />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <label htmlFor="search-input" className="visually-hidden">{t.search.label}</label>
          <input
            id="search-input"
            ref={inputRef}
            className="search-box__input"
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck="false"
            aria-describedby="search-hint"
            placeholder={topics.length ? t.search.placeholderMore : t.search.placeholder}
            value={draft}
            onChange={onInput}
            onKeyDown={onKeyDown}
          />
        </div>
        {after}
      </form>
      <p id="search-hint" className="search-box__hint">{t.search.hint}</p>
    </div>
  );
}
