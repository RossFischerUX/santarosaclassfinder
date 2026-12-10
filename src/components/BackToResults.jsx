import { Link, useLocation, useNavigate } from 'react-router';
import { t } from '../strings/index.js';

// "‹ Results": back to the list the student came from, with its search and filters. A course card
// passes that address in the link's state; when the previous history entry is that list, the link
// acts like the browser's Back (so the scroll position comes back too). Opened from a shared link,
// it goes to the results with the filters carried in this page's address.
export default function BackToResults({ className, children }) {
  const location = useLocation();
  const navigate = useNavigate();
  const from = location.state?.from;
  const to = from ?? `/${location.search}`;

  const onClick = (e) => {
    const idx = window.history.state?.idx ?? 0;
    if (from && idx > 0) {
      e.preventDefault();
      navigate(-1);
    }
  };

  return (
    <Link to={to} className={className} onClick={onClick}>
      {children ?? t.course.backLabel}
    </Link>
  );
}
