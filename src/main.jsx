import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { TermDataProvider } from './data/TermData.jsx';
import App from './App.jsx';
import './styles/app.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <TermDataProvider>
        <App />
      </TermDataProvider>
    </BrowserRouter>
  </StrictMode>,
);
