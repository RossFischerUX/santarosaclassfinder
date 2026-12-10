import { t } from '../strings/index.js';

// One suggestion: a button that makes that one change (noresults.png). onPreview(target | null)
// tells the desktop panel (task 8) which filter to outline while it is hovered or focused.
function Fix({ fix, onFix, onPreview }) {
  const w = t.noResults;
  const show = () => onPreview?.(fix.target);
  const hide = () => onPreview?.(null);
  return (
    <li>
      <button
        type="button"
        className="fix"
        data-group={fix.target.group}
        data-option={fix.target.option ?? undefined}
        onClick={() => onFix(fix)}
        onMouseEnter={show}
        onMouseLeave={hide}
        onFocus={show}
        onBlur={hide}
      >
        <span className="fix__text">
          <span className="fix__label">{fix.label}</span>
          <span className="visually-hidden">{w.fixSep}</span>
          <span className="fix__detail">{fix.detail}</span>
          <span className="visually-hidden">{w.fixSep}</span>
        </span>
        <span className="fix__count">
          <span className="fix__courses">{w.courses(fix.courses)}</span>
          <span className="visually-hidden">, </span>
          <span className="fix__sections">{w.sections(fix.sections)}</span>
        </span>
      </button>
    </li>
  );
}

// The no-results state. info comes from src/lib/noResults.js: explainNoResults (filters left
// nothing) or explainNoMatches (the search found nothing). Its heading is the results heading
// (#results), so fixes and Clear all can send focus there, as everywhere else.
export default function NoResults({ info, topics, hasFilters, onFix, onClearAll, onClearSearch, onPreview }) {
  const w = t.noResults;
  const fixes = info.fixes.length > 0 && (
    <ul className="no-results__fixes">
      {info.fixes.map((fix) => (
        <Fix key={fix.key} fix={fix} onFix={onFix} onPreview={onPreview} />
      ))}
    </ul>
  );

  if (info.kind === 'search') {
    return (
      <section className="no-results" aria-labelledby="results">
        <div className="no-results__intro">
          <h2 className="no-results__title" id="results" tabIndex={-1}>{info.heading}</h2>
          <p className="no-results__text">{info.hint}</p>
          {fixes && <p className="no-results__text">{w.wordsPrompt}</p>}
        </div>
        {fixes}
        <button type="button" className="button button--secondary no-results__clear" onClick={onClearSearch}>
          {hasFilters ? w.clearSearchAndFilters : w.clearSearch}
        </button>
      </section>
    );
  }

  return (
    <section className="no-results" aria-labelledby="results">
      <div className="no-results__intro">
        <h2 className="no-results__title" id="results" tabIndex={-1}>{info.heading}</h2>
        <p className="no-results__text">
          {info.reason} {info.prompt}
        </p>
      </div>
      {fixes}
      {info.noHelp.length > 0 && <p className="no-results__note">{w.noHelp(info.noHelp)}</p>}
      <div className="no-results__end">
        <button
          type="button"
          className="button button--secondary no-results__clear"
          aria-describedby={topics.length ? 'no-results-keeps' : undefined}
          onClick={onClearAll}
        >
          {w.clearAll}
        </button>
        {topics.length > 0 && (
          <p className="no-results__note no-results__keeps" id="no-results-keeps">{w.clearKeeps(topics)}</p>
        )}
      </div>
    </section>
  );
}
