import { Fragment } from 'react';
import { t } from '../../strings/index.js';
import { formatSectionUnits } from '../../lib/format.js';
import { copyText, markCopied, useCopied } from '../../lib/copied.js';
import { trackCrnCopy } from '../../lib/analytics.js';
import { useAnnounce } from '../Announcer.jsx';
import { CheckIcon, CopyIcon, ExternalIcon, WarningIcon } from '../Icons.jsx';

function CopyButton({ crn, code }) {
  const copied = useCopied(crn);
  const announce = useAnnounce();
  return (
    <button
      type="button"
      className={`checklist__copy${copied ? ' is-copied' : ''}`}
      aria-label={copied ? t.shortlist.copiedLabel(crn, code) : t.shortlist.copyLabel(crn, code)}
      onClick={async () => {
        if (await copyText(crn)) {
          markCopied(crn);
          trackCrnCopy('checklist', code);
          announce(t.section.copiedAnnounce(crn));
        }
      }}
    >
      {copied ? <><CheckIcon />{t.section.copied}</> : <><CopyIcon />{t.shortlist.copy}</>}
    </button>
  );
}

// "Register in Bear Cub Hub": the button, Banner's steps, then each CRN numbered with its own Copy
// button that ticks it off (Banner takes one CRN per box). Cancelled sections aren't listed.
// entries: [{ crn, code, section }], conflicted: Set of CRNs.
// rowProps(crn): useWeekHighlight's handlers; a row hovered or holding focus (its Copy button) shows
// that section on the week above.
export default function RegisterChecklist({ entries, conflicted, termName, rowProps }) {
  return (
    <section className="checklist" aria-labelledby="register" >
      <h2 className="sl-page__h2" id="register" tabIndex={-1}>{t.shortlist.registerTitle}</h2>
      {/* A new tab, so the schedule and its Copy buttons stay open beside Bear Cub Hub while registering. */}
      <a href={t.links.bearCubHubRegister} target="_blank" rel="noopener noreferrer" className="button button--primary checklist__open">
        <span>
          {t.shortlist.openRegistration}
          <span className="visually-hidden">{t.shortlist.openRegistrationHidden} {t.footer.newTabHint}</span>
          &nbsp;<ExternalIcon />
        </span>
      </a>
      <ol className="checklist__steps">
        {t.shortlist.steps(termName).map((parts, i) => (
          <li key={i}>
            {parts.map((p, j) => (typeof p === 'string' ? <Fragment key={j}>{p}</Fragment> : <strong key={j}>{p.b}</strong>))}
          </li>
        ))}
      </ol>
      {entries.length > 0 && (
        <ol className="checklist__crns" aria-label={t.shortlist.crnListLabel}>
          {entries.map((e, i) => (
            <li key={e.crn} {...rowProps?.(e.crn)}>
              <span className="checklist__num" aria-hidden="true">{i + 1}</span>
              <span className="checklist__what">
                <span className="checklist__crn">{e.crn}</span>
                <span className="checklist__code">{[e.code, e.section && formatSectionUnits(e.section)].filter(Boolean).join(t.format.sep)}</span>
                {conflicted.has(e.crn) && (
                  <span className="checklist__conflict">
                    <WarningIcon />
                    {t.shortlist.crnConflict}
                  </span>
                )}
              </span>
              <CopyButton crn={e.crn} code={e.code} />
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
