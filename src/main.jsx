import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { TermDataProvider } from './data/TermData.jsx';
import { AnnouncerProvider } from './components/Announcer.jsx';
import { ShortlistProvider } from './data/Shortlist.jsx';
import { DesktopProvider } from './data/Desktop.jsx';
import App from './App.jsx';
import { startAnalytics } from './lib/analytics.js';
import './styles/app.css';

startAnalytics();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AnnouncerProvider>
        <TermDataProvider>
          <ShortlistProvider>
            <DesktopProvider>
              <App />
            </DesktopProvider>
          </ShortlistProvider>
        </TermDataProvider>
      </AnnouncerProvider>
    </BrowserRouter>
  </StrictMode>,
);
