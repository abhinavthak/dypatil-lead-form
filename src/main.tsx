import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './playground/playground.css';
import App from './playground/App';

// Loaded fine: allow the stale-page reload again next time, and drop its cache-busting ?v= from the address bar.
sessionStorage.removeItem('lf-stale-reload');
const url = new URL(location.href);
if (url.searchParams.has('v')) {
  url.searchParams.delete('v');
  history.replaceState(history.state, '', url);
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
