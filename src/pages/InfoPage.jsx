import { Link } from 'react-router';
import { useDocumentTitle } from '../lib/useDocumentTitle.js';
import ExternalLink from '../components/ExternalLink.jsx';

// A short plain-text page (About, Accessibility, Send feedback, Page not found). content comes from
// src/strings: { title, intro, sections: [{ heading, body: [paragraphs] }], links: [{ to | href, label }] }.
// mark: the brand mark (design/brand, decorative) beside the title and lead (the About page).
export default function InfoPage({ content, mark = false }) {
  useDocumentTitle(content.title);
  const head = (
    <>
      <h1 className="prose-page__title">{content.title}</h1>
      <p className="prose-page__lead">{content.intro}</p>
    </>
  );
  return (
    <div className="prose-page">
      {mark ? (
        <div className="prose-page__brand">
          <img className="brand-mark" src="/mark-navy.svg" alt="" width="64" height="64" />
          <div className="prose-page__brand-text">{head}</div>
        </div>
      ) : head}
      {content.sections.map((s) => (
        <section key={s.heading} className="prose-page__section">
          <h2>{s.heading}</h2>
          {s.body.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </section>
      ))}
      {content.links?.length > 0 && (
        <ul className="prose-page__links">
          {content.links.map((l) => (
            <li key={l.label}>{l.to ? <Link to={l.to}>{l.label}</Link> : <ExternalLink href={l.href}>{l.label}</ExternalLink>}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
