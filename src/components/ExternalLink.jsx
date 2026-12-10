import { t } from '../strings/index.js';
import { ExternalIcon } from './Icons.jsx';

// A link to another site: an arrow icon for sighted users, "(another site)" for screen readers.
export default function ExternalLink({ href, className, children }) {
  return (
    <a href={href} rel="noopener" className={className}>
      <span>
        {children}
        {'\u2060'}{/* word joiner: the arrow stays with the last word */}
        <ExternalIcon />
        <span className="visually-hidden"> {t.footer.externalHint}</span>
      </span>
    </a>
  );
}
