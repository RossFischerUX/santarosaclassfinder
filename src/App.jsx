import { useEffect, useRef } from 'react';
import { Outlet, Route, Routes, useLocation, useNavigationType } from 'react-router';
import { t } from './strings/index.js';
import SiteHeader from './components/SiteHeader.jsx';
import SiteFooter from './components/SiteFooter.jsx';
import ResultsPage from './pages/ResultsPage.jsx';
import PlaceholderPage from './pages/PlaceholderPage.jsx';
import CoursePage from './pages/CoursePage.jsx';
import ShortlistPage from './pages/ShortlistPage.jsx';
import PrivacyPage from './pages/PrivacyPage.jsx';
import SkipLinks from './components/SkipLinks.jsx';
import BackToResults from './components/BackToResults.jsx';
import { ChevronLeftIcon } from './components/Icons.jsx';
import { useLoadAnnouncements } from './data/useLoadAnnouncements.js';

function Layout() {
  const mainRef = useRef(null);
  const { pathname } = useLocation();
  const navType = useNavigationType();
  const onCourse = pathname.startsWith('/course/');
  const first = useRef(true);
  useLoadAnnouncements();

  // After a route change, move focus to the new page's content so screen readers start there.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    // A new page starts at the top; Back and Forward (POP) leave the browser's scroll restoring alone.
    if (navType !== 'POP') window.scrollTo(0, 0);
    mainRef.current?.focus({ preventScroll: true });
  }, [pathname]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="page">
      <SkipLinks />
      <SiteHeader />
      {onCourse && (
        <nav className="back-bar" aria-label={t.course.backNav}>
          <BackToResults className="back-bar__link">
            <ChevronLeftIcon size={20} />
            {t.course.backLabel}
          </BackToResults>
        </nav>
      )}
      <main id="main" ref={mainRef} tabIndex={-1} className={`page__main${onCourse ? ' page__main--course' : ''}`}>
        <Outlet />
      </main>
      <SiteFooter />
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<ResultsPage />} />
        <Route path="course/:id" element={<CoursePage />} />
        <Route path="shortlist" element={<ShortlistPage />} />
        <Route path="about" element={<PlaceholderPage title={t.pages.about} />} />
        <Route path="feedback" element={<PlaceholderPage title={t.pages.feedback} />} />
        <Route path="privacy" element={<PrivacyPage />} />
        <Route path="accessibility" element={<PlaceholderPage title={t.pages.accessibility} />} />
        <Route path="*" element={<PlaceholderPage title={t.pages.notFound} body={t.pages.notFoundBody} />} />
      </Route>
    </Routes>
  );
}
