import { Link } from 'react-router';
import { useDocumentTitle } from '../lib/useDocumentTitle.js';
import ExternalLink from '../components/ExternalLink.jsx';

// A short plain-text page (About, Accessibility, Send feedback, Page not found). content comes from
// src/strings: { title, intro, sections: [{ heading, body: [paragraphs] }], links: [{ to | href, label }] }.
export default function InfoPage({ content }) {
  useDocumentTitle(content.title);
  return (
    <div className="prose-page">
      <h1 className="prose-page__title">{content.title}</h1>
      <p className="prose-page__lead">{content.intro}</p>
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
