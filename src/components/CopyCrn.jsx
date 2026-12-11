import { t } from '../strings/index.js';
import { copyText, markCopied, useCopied } from '../lib/copied.js';
import { trackCrnCopy } from '../lib/analytics.js';
import { useAnnounce } from './Announcer.jsx';
import { CheckIcon, CopyIcon } from './Icons.jsx';

// "CRN 31855" and a copy icon: tap to copy. Its name comes from its visible text plus hidden words, so the
// visible "Copied" with its check and what a screen reader hears always change together.
export default function CopyCrn({ crn, code }) {
  const copied = useCopied(crn);
  const announce = useAnnounce();

  const onClick = async () => {
    if (await copyText(crn)) {
      markCopied(crn);
      trackCrnCopy('section', code);
      announce(t.section.copiedAnnounce(crn));
    }
  };

  return (
    <button type="button" className="crn-button" onClick={onClick}>
      {!copied && <span className="visually-hidden">{t.section.copyPrefix}</span>}
      <span className="crn-button__word">{t.section.crnWord}</span>
      <span className="crn-button__crn">{crn}</span>
      <span className="visually-hidden">{t.section.copyFor(code)}</span>
      {copied ? <span className="crn-button__done"><CheckIcon />{t.section.copied}</span> : <CopyIcon />}
    </button>
  );
}
