import { useEffect, useRef } from 'react';
import { Outlet, Route, Routes, useLocation } from 'react-router';
import { t } from './strings/index.js';
import SiteHeader from './components/SiteHeader.jsx';
import SiteFooter from './components/SiteFooter.jsx';
import ResultsPage from './pages/ResultsPage.jsx';
import PlaceholderPage from './pages/PlaceholderPage.jsx';

function Layout() {
  const mainRef = useRef(null);
  const { pathname } = useLocation();
  const first = useRef(true);

  // After a route change, move focus to the new page's content so screen readers start there.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    mainRef.current?.focus();
  }, [pathname]);

  return (
    <div className="page">
      <a className="skip-link" href="#main">{t.skipLink}</a>
      <SiteHeader shortlistCount={0} />
      <main id="main" ref={mainRef} tabIndex={-1} className="page__main">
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
        <Route path="shortlist" element={<PlaceholderPage title={t.pages.shortlist} />} />
        <Route path="about" element={<PlaceholderPage title={t.pages.about} />} />
        <Route path="feedback" element={<PlaceholderPage title={t.pages.feedback} />} />
        <Route path="privacy" element={<PlaceholderPage title={t.pages.privacy} />} />
        <Route path="accessibility" element={<PlaceholderPage title={t.pages.accessibility} />} />
        <Route path="*" element={<PlaceholderPage title={t.pages.notFound} body={t.pages.notFoundBody} />} />
      </Route>
    </Routes>
  );
}
