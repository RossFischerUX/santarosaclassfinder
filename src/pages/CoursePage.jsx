import { Link, useParams } from 'react-router';
import { t } from '../strings/index.js';
import { useTermData } from '../data/TermData.jsx';
import { useDocumentTitle } from '../lib/useDocumentTitle.js';

// Placeholder for the course detail page (build task 5). It names the course so "See all N
// sections" lands somewhere real.
export default function CoursePage() {
  const { id } = useParams();
  const { term } = useTermData();
  const course = term?.courses.find((c) => c.id === id);
  const title = course ? t.course.title(course.id, course.title) : id;
  useDocumentTitle(title);

  return (
    <div className="placeholder">
      <h1 className="placeholder__title">{title}</h1>
      <p>{term && !course ? t.course.notFound : t.course.comingSoon}</p>
      <p><Link to="/">{t.pages.backToClasses}</Link></p>
    </div>
  );
}
