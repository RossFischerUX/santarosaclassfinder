import { t } from '../strings/index.js';
import { ExternalIcon } from './Icons.jsx';

// A link to another site: an arrow icon for sighted users, "(another site)" for screen readers.
// The last word and the arrow never wrap apart.
export function WithArrow({ children }) {
  if (typeof children !== 'string') return <>{children}<ExternalIcon /></>;
  const i = children.lastIndexOf(' ');
  return (
    <>
      {children.slice(0, i + 1)}
      <span className="nowrap">{children.slice(i + 1)}<ExternalIcon /></span>
    </>
  );
}

export default function ExternalLink({ href, className, children }) {
  return (
    <a href={href} rel="noopener" className={className}>
      <span>
        <WithArrow>{children}</WithArrow>
        <span className="visually-hidden"> {t.footer.externalHint}</span>
      </span>
    </a>
  );
}
