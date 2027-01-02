import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import './styles/main.css';
import App from './App.jsx';
import ErrorBoundary from './components/common/ErrorBoundary';

// After a deploy, an open tab may ask for a chunk that no longer exists: reload once to get the new build
window.addEventListener('vite:preloadError', (event) => {
  const last = Number(sessionStorage.getItem('chunk_reload_at') || 0);
  if (Date.now() - last < 60000) return;
  sessionStorage.setItem('chunk_reload_at', String(Date.now()));
  event.preventDefault();
  window.location.reload();
});

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
);
