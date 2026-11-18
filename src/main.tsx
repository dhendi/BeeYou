import './utils/autoCacheBust';
import './utils/migrateLegacyStorage';
import { ensurePersistentStorage } from './utils/offlineStorage';
import { purgeLegacyApiCaches } from './utils/pwaCacheCleaner';
import { initServiceWorkerUpdates } from './utils/serviceWorkerUpdate';
import { initAccessibilityPreferences } from './utils/a11yPreferences';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary';
import './index.css';

// Request persistent storage
if (typeof window !== 'undefined') {
  ensurePersistentStorage().catch(() => {});
  purgeLegacyApiCaches().catch(() => {});
}

// Automatically check and activate the latest PWA bundle on load
if (typeof window !== 'undefined' && 'serviceWorker' in navigator && import.meta.env.PROD) {
  initServiceWorkerUpdates();
}

// Initialize persisted accessibility preferences immediately before first render
if (typeof window !== 'undefined') {
  initAccessibilityPreferences();
}

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);
