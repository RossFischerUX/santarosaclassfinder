import { useEffect, useRef } from 'react';
import { Outlet, Route, Routes, useLocation, useNavigationType } from 'react-router';
import { t } from './strings/index.js';
import SiteHeader from './components/SiteHeader.jsx';
import SiteFooter from './components/SiteFooter.jsx';
import ResultsPage from './pages/ResultsPage.jsx';
import InfoPage from './pages/InfoPage.jsx';
import CoursePage from './pages/CoursePage.jsx';
import ShortlistPage from './pages/ShortlistPage.jsx';
import PrivacyPage from './pages/PrivacyPage.jsx';
import SkipLinks from './components/SkipLinks.jsx';
import BackToResults from './components/BackToResults.jsx';
import { ChevronLeftIcon } from './components/Icons.jsx';
import { useLoadAnnouncements } from './data/useLoadAnnouncements.js';
import { useDesktop } from './data/Desktop.jsx';
import ShortlistRail from './components/desktop/ShortlistRail.jsx';

function Layout() {
  const mainRef = useRef(null);
  const { pathname } = useLocation();
  const navType = useNavigationType();
  const onCourse = pathname.startsWith('/course/');
  const onShortlist = pathname === '/shortlist';
  const { railPage, filtersPage, open, setFiltersSlot } = useDesktop();
  // Desktop (900 px+): [filter panel] [main] [shortlist rail]. The results page fills the filter
  // slot with a portal; the rail is on the results and course pages.
  const deskClass = [
    'desk',
    filtersPage && 'has-filters',
    filtersPage && !open.filters && 'filters-collapsed',
    railPage && 'has-rail',
    railPage && !open.rail && 'rail-collapsed',
  ].filter(Boolean).join(' ');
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
      {(onCourse || onShortlist) && (
        <nav className={`back-bar${onShortlist ? ' back-bar--desktop-only' : ''}`} aria-label={t.course.backNav}>
          <BackToResults className="back-bar__link">
            <ChevronLeftIcon size={20} />
            {t.course.backLabel}
          </BackToResults>
        </nav>
      )}
      <div className={deskClass}>
        {filtersPage && <div className="desk__slot" ref={setFiltersSlot} />}
        <main
          id="main"
          ref={mainRef}
          tabIndex={-1}
          className={`page__main${onCourse ? ' page__main--course' : ''}${onShortlist ? ' page__main--shortlist' : ''}`}
        >
          <Outlet />
        </main>
        {railPage && <ShortlistRail />}
      </div>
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
        <Route path="about" element={<InfoPage content={t.about} mark />} />
        <Route path="feedback" element={<InfoPage content={t.feedback} />} />
        <Route path="privacy" element={<PrivacyPage />} />
        <Route path="accessibility" element={<InfoPage content={t.accessibility} />} />
        <Route path="*" element={<InfoPage content={t.notFound} />} />
      </Route>
    </Routes>
  );
}
