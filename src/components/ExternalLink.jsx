import { t } from '../strings/index.js';

// A link to another site: "↗" for sighted users, "(another site)" for screen readers.
export default function ExternalLink({ href, className, children }) {
  return (
    <a href={href} rel="noopener" className={className}>
      <span>
        {children}
        <span aria-hidden="true">&nbsp;↗</span>
        <span className="visually-hidden"> {t.footer.externalHint}</span>
      </span>
    </a>
  );
}
